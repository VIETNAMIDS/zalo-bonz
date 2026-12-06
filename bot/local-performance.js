(() => {
  "use strict";

  const root = document.documentElement;
  const CHAT_MEDIA_SELECTOR = ".message-view__scroll img, .message-view__scroll video, .media-store img, .media-store video";
  const VIDEO_SELECTOR = "video";
  const GLASS_STYLE_IDS = ["zalo-glass-style"];

  const mediaOriginals = new WeakMap();
  const tunedMediaSet = new WeakSet();
  let observedVideos = new WeakSet();
  const pendingNodes = new Set();

  let turbo = false;
  let mediaDefer = false;
  let domObserver = null;
  let headObserver = null;
  let videoIO = null;
  let flushHandle = 0;
  let flushViaIdle = false;

  // Snapshot of window.__rbTasks suspended while Turbo is active.
  let suspendedTasks = null;
  let savedThemeCss = null;

  const stats = {
    tunedMedia: 0,
    parkedVideos: 0,
    disabledGlassSheets: 0,
    suspendedTasks: 0,
  };

  /* ------------------------------------------------------------------ *
   * 1) Disable heavy glass/blur stylesheets & strip blur from theme vars
   * ------------------------------------------------------------------ */
  function stripThemeBlur() {
    const themeStyle = document.getElementById("ruaxbonz-theme-vars");
    if (!themeStyle) return;
    if (turbo) {
      const current = themeStyle.textContent || "";
      if (/backdrop-filter\s*:/i.test(current)) {
        if (savedThemeCss === null) savedThemeCss = current;
        themeStyle.textContent = current.replace(/-webkit-backdrop-filter\s*:[^;]+;|backdrop-filter\s*:[^;]+;/gi, "");
      }
    } else if (savedThemeCss !== null) {
      themeStyle.textContent = savedThemeCss;
      savedThemeCss = null;
    }
  }

  function setGlassSheetsDisabled(disabled) {
    let count = 0;
    for (let i = 0; i < GLASS_STYLE_IDS.length; i++) {
      const el = document.getElementById(GLASS_STYLE_IDS[i]);
      if (el) {
        el.disabled = disabled;
        if (disabled) count++;
      }
    }
    stats.disabledGlassSheets = count;
    stripThemeBlur();

    if (disabled && !headObserver && document.head) {
      headObserver = new MutationObserver(() => {
        if (turbo) stripThemeBlur();
      });
      headObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    } else if (!disabled && headObserver) {
      headObserver.disconnect();
      headObserver = null;
    }
  }

  /* ------------------------------------------------------------------ *
   * 2) Suspend heavy ruaxbonz __rbTasks DOM-scanners while Turbo is ON.
   * ------------------------------------------------------------------ */
  function setTasksSuspended(suspend) {
    if (suspend) {
      if (suspendedTasks === null && Array.isArray(window.__rbTasks) && window.__rbTasks.length > 0) {
        suspendedTasks = window.__rbTasks.slice();
        window.__rbTasks.length = 0;
        stats.suspendedTasks = suspendedTasks.length;
      }
    } else if (suspendedTasks !== null) {
      if (!Array.isArray(window.__rbTasks)) window.__rbTasks = [];
      for (let i = 0; i < suspendedTasks.length; i++) {
        if (!window.__rbTasks.includes(suspendedTasks[i])) {
          window.__rbTasks.push(suspendedTasks[i]);
        }
      }
      suspendedTasks = null;
      stats.suspendedTasks = 0;
    }
  }

  /* ------------------------------------------------------------------ *
   * 3) Batched DOM scanning — one observer, idle-coalesced, zero jank.
   * ------------------------------------------------------------------ */
  function cancelScheduledFlush() {
    if (!flushHandle) return;
    if (flushViaIdle && typeof cancelIdleCallback === "function") {
      cancelIdleCallback(flushHandle);
    } else {
      clearTimeout(flushHandle);
    }
    flushHandle = 0;
    flushViaIdle = false;
  }

  function processNode(node) {
    if (!node || node.nodeType !== 1 || !node.isConnected) return;
    if (mediaDefer) {
      if (node.matches(CHAT_MEDIA_SELECTOR)) tuneMedia(node);
      const mediaList = node.querySelectorAll(CHAT_MEDIA_SELECTOR);
      for (let i = 0; i < mediaList.length; i++) tuneMedia(mediaList[i]);
    }
    if (turbo) {
      if (node.tagName === "VIDEO") watchVideo(node);
      const videos = node.querySelectorAll(VIDEO_SELECTOR);
      for (let i = 0; i < videos.length; i++) watchVideo(videos[i]);
    }
  }

  function flushPendingNodes() {
    flushHandle = 0;
    flushViaIdle = false;
    if ((!turbo && !mediaDefer) || document.hidden) {
      pendingNodes.clear();
      return;
    }
    const batch = Array.from(pendingNodes);
    pendingNodes.clear();
    for (let i = 0; i < batch.length; i++) {
      processNode(batch[i]);
    }
  }

  function scheduleFlush() {
    if (flushHandle) return;
    if (typeof requestIdleCallback === "function") {
      flushViaIdle = true;
      flushHandle = requestIdleCallback(flushPendingNodes, { timeout: 600 });
    } else {
      flushViaIdle = false;
      flushHandle = setTimeout(flushPendingNodes, 200);
    }
  }

  function syncDomObserver() {
    const needObserver = turbo || mediaDefer;
    if (needObserver && !domObserver && document.body) {
      domObserver = new MutationObserver((records) => {
        if (document.hidden) return;
        for (let i = 0; i < records.length; i++) {
          const added = records[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.nodeType === 1) pendingNodes.add(node);
          }
        }
        if (pendingNodes.size > 0) scheduleFlush();
      });
      domObserver.observe(document.body, { childList: true, subtree: true });
    } else if (!needObserver && domObserver) {
      domObserver.disconnect();
      domObserver = null;
      pendingNodes.clear();
      cancelScheduledFlush();
    }
  }

  /* ------------------------------------------------------------------ *
   * 4) Data saver: defer loading/decoding of chat media (images/videos).
   * ------------------------------------------------------------------ */
  function tuneMedia(element) {
    if (!element || tunedMediaSet.has(element)) return;
    const isVideo = element.tagName === "VIDEO";
    const flags = isVideo
      ? { preload: "none", autoplay: null }
      : { loading: "lazy", decoding: "async", fetchpriority: "low" };

    const previous = {};
    for (const [name, value] of Object.entries(flags)) {
      previous[name] = element.getAttribute(name);
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
    mediaOriginals.set(element, previous);
    tunedMediaSet.add(element);
    stats.tunedMedia++;
  }

  function restoreMedia(element) {
    const previous = mediaOriginals.get(element);
    if (!previous) return;
    for (const [name, value] of Object.entries(previous)) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
    mediaOriginals.delete(element);
    tunedMediaSet.delete(element);
  }

  function setMediaDefer(enabled) {
    if (enabled === mediaDefer) return;
    mediaDefer = enabled;
    if (!enabled) {
      document.querySelectorAll(CHAT_MEDIA_SELECTOR).forEach(restoreMedia);
      stats.tunedMedia = 0;
      syncDomObserver();
      return;
    }
    document.querySelectorAll(CHAT_MEDIA_SELECTOR).forEach(tuneMedia);
    syncDomObserver();
  }

  /* ------------------------------------------------------------------ *
   * 5) Offscreen & hidden-window video parking via IntersectionObserver.
   * ------------------------------------------------------------------ */
  function parkVideo(video) {
    if (!video || video.paused) return;
    try {
      video.pause();
      if (video.dataset.rbParked !== "1") {
        video.dataset.rbParked = "1";
        stats.parkedVideos++;
      }
    } catch {}
  }

  function ensureVideoObserver() {
    if (videoIO || typeof IntersectionObserver !== "function") return;
    videoIO = new IntersectionObserver((entries) => {
      if (!turbo) return;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (!entry.isIntersecting) {
          parkVideo(entry.target);
        } else if (entry.target.dataset.rbParked === "1") {
          delete entry.target.dataset.rbParked;
        }
      }
    }, { threshold: 0.01 });
  }

  function watchVideo(video) {
    if (!video || observedVideos.has(video)) return;
    ensureVideoObserver();
    if (videoIO) {
      videoIO.observe(video);
      observedVideos.add(video);
    }
  }

  function pauseAllPlayingVideos() {
    if (!turbo) return;
    const videos = document.querySelectorAll(VIDEO_SELECTOR);
    for (let i = 0; i < videos.length; i++) parkVideo(videos[i]);
  }

  function onVisibilityChange() {
    const hidden = document.hidden;
    root.classList.toggle("rb-app-hidden", turbo && hidden);
    if (turbo && hidden) {
      pauseAllPlayingVideos();
    }
  }

  function setTurbo(enabled) {
    if (enabled === turbo) return;
    turbo = enabled;
    root.classList.toggle("rb-low-power", enabled);
    root.classList.toggle("rb-app-hidden", enabled && document.hidden);
    setGlassSheetsDisabled(enabled);
    setTasksSuspended(enabled);

    if (enabled) {
      root.style.scrollBehavior = "auto";
      ensureVideoObserver();
      document.querySelectorAll(VIDEO_SELECTOR).forEach(watchVideo);
      document.addEventListener("visibilitychange", onVisibilityChange);
      if (document.hidden) pauseAllPlayingVideos();
    } else {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      root.classList.remove("rb-app-hidden");
      root.style.scrollBehavior = "";
      if (videoIO) {
        videoIO.disconnect();
        videoIO = null;
      }
      observedVideos = new WeakSet();
      document.querySelectorAll("video[data-rb-parked]").forEach((video) => {
        delete video.dataset.rbParked;
      });
      stats.parkedVideos = 0;
    }
    syncDomObserver();
  }

  /* ------------------------------------------------------------------ *
   * Public API — called by local-chat.js whenever preferences change.
   * ------------------------------------------------------------------ */
  function applyPreferences({ lowPower, dataSaver } = {}) {
    const wantTurbo = lowPower === true;
    const wantMediaDefer = wantTurbo || dataSaver === true;
    setTurbo(wantTurbo);
    setMediaDefer(wantMediaDefer);
  }

  applyPreferences.getState = () => ({
    turbo,
    mediaDefer,
    hidden: document.hidden,
    tunedMedia: stats.tunedMedia,
    parkedVideos: stats.parkedVideos,
    disabledGlassSheets: stats.disabledGlassSheets,
    suspendedTasks: stats.suspendedTasks,
  });

  window.__rbLocalPerformance = applyPreferences;
  window.__rbLocalPerformanceState = applyPreferences.getState;
})();
