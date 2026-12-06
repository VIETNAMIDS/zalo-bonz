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

  let suspendedTasks = null;
  let savedThemeCss = null;

  const stats = {
    tunedMedia: 0,
    parkedVideos: 0,
    disabledGlassSheets: 0,
    suspendedTasks: 0,
  };

  function 清除主题模糊() {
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

  function 切换玻璃样式表(disabled) {
    let count = 0;
    for (let i = 0; i < GLASS_STYLE_IDS.length; i++) {
      const el = document.getElementById(GLASS_STYLE_IDS[i]);
      if (el) {
        el.disabled = disabled;
        if (disabled) count++;
      }
    }
    stats.disabledGlassSheets = count;
    清除主题模糊();

    if (disabled && !headObserver && document.head) {
      headObserver = new MutationObserver(() => {
        if (turbo) 清除主题模糊();
      });
      headObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    } else if (!disabled && headObserver) {
      headObserver.disconnect();
      headObserver = null;
    }
  }

  function 挂起后台任务(suspend) {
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

  function 取消延迟扫描() {
    if (!flushHandle) return;
    if (flushViaIdle && typeof cancelIdleCallback === "function") {
      cancelIdleCallback(flushHandle);
    } else {
      clearTimeout(flushHandle);
    }
    flushHandle = 0;
    flushViaIdle = false;
  }

  function 处理节点(node) {
    if (!node || node.nodeType !== 1 || !node.isConnected) return;
    if (mediaDefer) {
      if (node.matches(CHAT_MEDIA_SELECTOR)) 优化媒体元素(node);
      const mediaList = node.querySelectorAll(CHAT_MEDIA_SELECTOR);
      for (let i = 0; i < mediaList.length; i++) 优化媒体元素(mediaList[i]);
    }
    if (turbo) {
      if (node.tagName === "VIDEO") 监控视频元素(node);
      const videos = node.querySelectorAll(VIDEO_SELECTOR);
      for (let i = 0; i < videos.length; i++) 监控视频元素(videos[i]);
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
      处理节点(batch[i]);
    }
  }

  function 调度扫描() {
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
        if (pendingNodes.size > 0) 调度扫描();
      });
      domObserver.observe(document.body, { childList: true, subtree: true });
    } else if (!needObserver && domObserver) {
      domObserver.disconnect();
      domObserver = null;
      pendingNodes.clear();
      取消延迟扫描();
    }
  }

  function 优化媒体元素(element) {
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

  function 恢复媒体元素(element) {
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
      document.querySelectorAll(CHAT_MEDIA_SELECTOR).forEach(恢复媒体元素);
      stats.tunedMedia = 0;
      syncDomObserver();
      return;
    }
    document.querySelectorAll(CHAT_MEDIA_SELECTOR).forEach(优化媒体元素);
    syncDomObserver();
  }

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

  function 初始化视频观察器() {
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

  function 监控视频元素(video) {
    if (!video || observedVideos.has(video)) return;
    初始化视频观察器();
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
    切换玻璃样式表(enabled);
    挂起后台任务(enabled);

    if (enabled) {
      root.style.scrollBehavior = "auto";
      初始化视频观察器();
      document.querySelectorAll(VIDEO_SELECTOR).forEach(监控视频元素);
      document.addEventListener("visibilitychange", onVisibilityChange);
      if (document.hidden) pauseAllPlayingVideos();
      try { window.rbUpdater?.trimRam?.(); } catch {}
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
  window.__rbPerf = {
    toggle: () => {
      const next = !turbo;
      setTurbo(next);
      setMediaDefer(next);
      return next;
    },
  };
})();
