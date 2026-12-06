(() => {
  "use strict";
  const key = "ruaxbonz.localBot.v1";
  const copy = {
    vi: { title: "Bot local", preview: "Gõ /menu để mở tùy chọn", private: "Chỉ mình bạn · Trên thiết bị này", close: "Đóng",
      prompt: "Nhập /menu…", send: "Gửi", menu: "Bạn muốn bot dùng ngôn ngữ nào?",
      changed: "Đã chuyển sang tiếng Việt.", help: "Gõ /menu để chọn ngôn ngữ.", welcome: "Chào bạn! Gõ /menu để mở tùy chọn." },
    en: { title: "Local Bot", preview: "Type /menu to open options", private: "Only you · On this device", close: "Close",
      prompt: "Enter /menu…", send: "Send", menu: "Which language should the bot use?",
      changed: "Switched to English.", help: "Type /menu to choose a language.", welcome: "Hi! Type /menu to open options." },
  };
  const extra = {
    vi: { settings: "Tùy chỉnh bot", prune: "Tự dọn tin cũ · giữ 30 tin", lowPower: "Siêu mượt · tối ưu toàn bộ Zalo", dataSaver: "Tiết kiệm mạng · tải media khi cần", name: "Tên bot", avatar: "Ảnh đại diện", background: "Ảnh nền", color: "Màu nền", save: "Lưu", choose: "Chọn ảnh", remove: "Gỡ", clear: "Xóa đoạn chat", confirm: "Xóa toàn bộ tin nhắn trong đoạn chat Bot local?", error: "Không lưu được tùy chỉnh trên máy.", file: "Chọn ảnh JPG, PNG hoặc WebP tối đa 30 MB.", native: "Chưa đổi được ngôn ngữ Zalo. Thử lại khi giao diện đã tải xong.", saved: "Đã lưu tùy chỉnh.", avatarSaved: "Đã đổi ảnh đại diện.", backgroundSaved: "Đã đổi ảnh nền.", loading: "Đang xử lý ảnh…", decodeError: "Không đọc được ảnh đã chọn." },
    en: { settings: "Customize bot", prune: "Auto-clean · keep 30 messages", lowPower: "Turbo · optimize all of Zalo", dataSaver: "Data saver · defer media loading", name: "Bot name", avatar: "Avatar", background: "Background image", color: "Background color", save: "Save", choose: "Choose image", remove: "Remove", clear: "Clear chat", confirm: "Clear all messages in this Local Bot chat?", error: "Couldn't save your settings on this device.", file: "Choose a JPG, PNG or WebP image up to 30 MB.", native: "Couldn't change Zalo's language. Try again when the app finishes loading.", saved: "Settings saved.", avatarSaved: "Avatar updated.", backgroundSaved: "Background image updated.", loading: "Processing image…", decodeError: "Could not read the selected image." }
  };
  copy.vi.menu = "Chọn ngôn ngữ cho ứng dụng Zalo PC.";
  copy.en.menu = "Choose the language for Zalo PC.";
  copy.vi.changed = "Đã chuyển giao diện Zalo PC sang tiếng Việt.";
  copy.en.changed = "Zalo PC is now in English.";
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  let language = prefs.language === "en" ? "en" : "vi";
  let requireZalo;
  function applyZaloLanguage(next) {
    const queue = window.webpackJsonp;
    if (!requireZalo && queue && queue.push !== Array.prototype.push) {
      const entry = "ruaxbonz/local-bot-language";
      queue.push([[], { [entry]: (_module, _exports, require) => { requireZalo = require; } }, [[entry]]]);
    }
    const dictionary = requireZalo?.m?.c51z && requireZalo("c51z").a;
    const indexes = requireZalo?.m?.["1pet"] && requireZalo("1pet");
    const index = next === "en" ? indexes?.LANG_INDEX_EN : indexes?.LANG_INDEX_VI;
    if (typeof dictionary?.changeToLang !== "function" || index === undefined) return false;
    dictionary.changeToLang(index);
    if (dictionary.getCurrentLanguageName() !== next) return false;
    try { window.$zapp?.changeLanguage?.(next); } catch {}
    return true;
  }

  function persist(changes) {
    const next = { ...prefs, ...changes };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      prefs = next;
      return true;
    } catch { return false; }
  }

  const row = document.createElement("button");
  row.type = "button";
  row.className = "rb-local-thread";
  row.setAttribute("aria-controls", "rb-local-chat-pane");
  row.innerHTML = '<span class="rb-local-avatar" aria-hidden="true">B</span><span class="rb-local-thread-text"><strong></strong><small></small></span>';

  const pane = document.createElement("section");
  pane.id = "rb-local-chat-pane";
  pane.className = "rb-local-chat-pane";
  pane.hidden = true;
  pane.setAttribute("aria-labelledby", "rb-local-chat-title");
  pane.innerHTML = `
    <header><span class="rb-local-avatar" aria-hidden="true">B</span>
      <div><h2 id="rb-local-chat-title"></h2><p></p></div>
      <button type="button" data-settings aria-expanded="false" aria-controls="rb-local-custom"></button><button type="button" data-close></button>
    </header>
    <div class="rb-local-custom" id="rb-local-custom" hidden>
      <h3 data-label="settings"></h3>
      <form data-name-form><label><span data-label="name"></span><input name="name" type="text" maxlength="32"></label><button data-label="save"></button></form>
      <div><label><span data-label="avatar"></span><span class="rb-local-file"><input type="file" data-image="avatar" accept="image/jpeg,image/png,image/webp"><span data-label="choose"></span></span></label><span class="rb-local-image-preview" data-preview="avatar" aria-hidden="true"></span><button type="button" data-remove="avatar" data-label="remove"></button></div>
      <div><label><span data-label="background"></span><span class="rb-local-file"><input type="file" data-image="background" accept="image/jpeg,image/png,image/webp"><span data-label="choose"></span></span></label><span class="rb-local-image-preview" data-preview="background" aria-hidden="true"></span><button type="button" data-remove="background" data-label="remove"></button></div>
      <div><label><span data-label="color"></span><input type="color"></label><button type="button" data-remove="color" data-label="remove"></button></div>
      <div><label class="rb-local-retention"><input type="checkbox" data-prune><span data-label="prune"></span></label></div>
      <div><label class="rb-local-retention"><input type="checkbox" data-perf="lowPower"><span data-label="lowPower"></span></label></div>
      <div><label class="rb-local-retention"><input type="checkbox" data-perf="dataSaver"><span data-label="dataSaver"></span></label></div>
      <div><button type="button" data-clear data-label="clear"></button><span data-feedback role="status"></span></div>
    </div>
    <div class="rb-local-entries" role="log" aria-live="polite"></div>
    <form data-compose><input type="text" autocomplete="off" spellcheck="false" maxlength="100">
      <button type="submit" data-send></button></form>`;

  const select = (selector) => pane.querySelector(selector);
  const input = select("[data-compose] input");
  const custom = select(".rb-local-custom");
  const feedback = select("[data-feedback]");
  const nameInput = select('[name="name"]');
  const entries = select(".rb-local-entries");
  let sidebar = null;

  const perfLabels = {
    vi: { lowPower: "Siêu mượt", dataSaver: "Tiết kiệm mạng", info: "Thông tin máy & Zalo", on: "Bật", off: "Tắt",
      status: (s) => `Trạng thái tối ưu:\n• Siêu mượt: ${s.turbo ? "Bật" : "Tắt"}\n• Tiết kiệm mạng: ${s.mediaDefer ? "Bật" : "Tắt"}\n• Task mod đã tạm dừng: ${s.suspendedTasks || 0}\n• Media đã hoãn: ${s.tunedMedia || 0}\n• Video đã tạm dừng ngoài màn hình: ${s.parkedVideos || 0}`,
      toggled: (name, enabled) => `${name}: ${enabled ? "Đã bật" : "Đã tắt"}.` },
    en: { lowPower: "Turbo", dataSaver: "Data saver", info: "System & Zalo info", on: "On", off: "Off",
      status: (s) => `Optimization status:\n• Turbo: ${s.turbo ? "On" : "Off"}\n• Data saver: ${s.mediaDefer ? "On" : "Off"}\n• Suspended mod tasks: ${s.suspendedTasks || 0}\n• Deferred media: ${s.tunedMedia || 0}\n• Parked offscreen videos: ${s.parkedVideos || 0}`,
      toggled: (name, enabled) => `${name}: ${enabled ? "Enabled" : "Disabled"}.` },
  };

  function getGpuInfo() {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) return "N/A";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "N/A") : String(gl.getParameter(gl.RENDERER) || "N/A");
    } catch { return "N/A"; }
  }

  function 获取系统与软件信息() {
    const ua = navigator.userAgent || "";
    const electronVer = (ua.match(/Electron\/([\d.]+)/i) || [])[1] || "N/A";
    const chromeVer = (ua.match(/Chrome\/([\d.]+)/i) || [])[1] || "N/A";
    const zaloVer = (ua.match(/Zalo(?:PC)?\/([\d.]+)/i) || [])[1] || window.$zapp?.appVersion || "25.2.2";
    const platform = navigator.userAgentData?.platform || navigator.platform || "Windows";
    const cores = navigator.hardwareConcurrency || "?";
    const ram = navigator.deviceMemory ? `~${navigator.deviceMemory} GB+` : "N/A";
    const heap = performance.memory
      ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} / ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
      : "N/A";
    const screenInfo = `${screen.width}x${screen.height} (${window.devicePixelRatio || 1}x)`;
    const gpu = getGpuInfo();
    const theme = document.documentElement.getAttribute("data-theme") || "default";
    const perf = window.__rbLocalPerformanceState?.() || { turbo: prefs.lowPower === true, mediaDefer: prefs.lowPower === true || prefs.dataSaver === true };

    if (language === "en") {
      return [
        "=== SYSTEM INFO ===",
        `• OS / Platform: ${platform}`,
        `• CPU threads: ${cores}`,
        `• Device RAM: ${ram}`,
        `• GPU: ${gpu}`,
        `• Screen: ${screenInfo}`,
        `• JS Heap: ${heap}`,
        "=== ZALO PC INFO ===",
        `• App: ruaxbonz Zalo PC v${zaloVer}`,
        `• Engine: Electron ${electronVer} · Chromium ${chromeVer}`,
        `• Theme: ${theme}`,
        `• Turbo: ${perf.turbo ? "On" : "Off"} · Data saver: ${perf.mediaDefer ? "On" : "Off"}`,
      ].join("\n");
    }
    return [
      "=== THÔNG TIN MÁY ===",
      `• Hệ điều hành: ${platform}`,
      `• CPU: ${cores} luồng`,
      `• RAM máy: ${ram}`,
      `• GPU: ${gpu}`,
      `• Màn hình: ${screenInfo}`,
      `• JS Heap: ${heap}`,
      "=== THÔNG TIN ZALO PC ===",
      `• Ứng dụng: ruaxbonz Zalo PC v${zaloVer}`,
      `• Nhân chạy: Electron ${electronVer} · Chromium ${chromeVer}`,
      `• Giao diện: ${theme}`,
      `• Siêu mượt: ${perf.turbo ? "Bật" : "Tắt"} · Tiết kiệm mạng: ${perf.mediaDefer ? "Bật" : "Tắt"}`,
    ].join("\n");
  }

  function paintPerfButton(button) {
    const labels = perfLabels[language];
    const field = button.dataset.perfMenu;
    const enabled = prefs[field] === true;
    button.textContent = labels[field] + " · " + (enabled ? labels.on : labels.off);
    button.setAttribute("aria-pressed", String(enabled));
  }

  function translate() {
    const t = copy[language];
    pane.lang = language;
    select("[data-prune]").checked = prefs.prune === true;
    custom.querySelectorAll("[data-perf]").forEach((control) => {
      control.checked = prefs[control.dataset.perf] === true;
    });
    window.__rbLocalPerformance?.(prefs);
    entries.querySelectorAll("[data-perf-menu]").forEach(paintPerfButton);
    const title = prefs.name || t.title;
    row.querySelector("strong").textContent = title;
    row.querySelector("small").textContent = t.preview;
    select("h2").textContent = title;
    select("header p").textContent = t.private;
    select("[data-close]").textContent = t.close;
    select("[data-send]").textContent = t.send;
    input.placeholder = t.prompt;
    input.setAttribute("aria-label", t.prompt);
    select("[data-settings]").textContent = extra[language].settings;
    custom.querySelectorAll("[data-label]").forEach((part) => {
      part.textContent = extra[language][part.dataset.label];
    });
    nameInput.value = prefs.name || "";
    nameInput.placeholder = t.title;
    select('input[type="color"]').value = prefs.color || "#101a2a";
    entries.style.backgroundColor = prefs.color || "";
    entries.style.backgroundImage = prefs.background && prefs.backgroundMode !== "color" ? 'url("' + prefs.background + '")' : "";
    for (const field of ["avatar", "background"]) {
      const preview = select('[data-preview="' + field + '"]');
      preview.hidden = !prefs[field];
      preview.style.backgroundImage = prefs[field] ? 'url("' + prefs[field] + '")' : "";
    }
    [row, pane].forEach((node) => {
      const avatar = node.querySelector(".rb-local-avatar");
      avatar.textContent = prefs.avatar ? "" : Array.from(title)[0] || "B";
      avatar.style.backgroundImage = prefs.avatar ? 'url("' + prefs.avatar + '")' : "";
    });
  }

  function 清理旧消息() {
    if (prefs.prune !== true) return;
    while (entries.children.length > 30) entries.firstElementChild.remove();
  }

  let audioContext;
  let islandTimer;
  function 触发回复提醒(title = prefs.name || copy[language].title) {
    const island = document.querySelector(".u459 .u459-i");
    if (island) {
      let ping = island.querySelector(".rb-local-island-ping");
      if (!ping) {
        ping = document.createElement("span");
        ping.className = "rb-local-island-ping";
        ping.setAttribute("aria-hidden", "true");
        island.appendChild(ping);
      }
      ping.textContent = title;
      clearTimeout(islandTimer);
      islandTimer = setTimeout(() => ping.remove(), 2200);
    }
    播放提示音();
  }

  function 播放提示音() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext ||= new Audio();
      const context = audioContext;
      context.resume().then(() => {
        const start = context.currentTime;
        const gain = context.createGain();
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(.12, start + .018);
        gain.gain.exponentialRampToValueAtTime(.001, start + .23);
        gain.connect(context.destination);
        [740, 990].forEach((frequency, index) => {
          const tone = context.createOscillator();
          tone.frequency.value = frequency;
          tone.connect(gain);
          tone.start(start + index * .07);
          tone.stop(start + .24);
          if (index === 1) tone.onended = () => gain.disconnect();
        });
      }).catch(() => {});
    } catch {}
  }

  function addMessage(text, side) {
    const bubble = document.createElement("div");
    bubble.className = "rb-local-bubble" + (side === "self" ? " rb-local-self" : "");
    bubble.textContent = text;
    entries.appendChild(bubble);
    清理旧消息();
    return bubble;
  }

  function choose(next, controls) {
    let changed = false;
    try { changed = applyZaloLanguage(next); } catch {}
    if (!changed) {
      addMessage(extra[language].native);
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    language = next;
    persist({ language });
    translate();
    controls.forEach((control) => control.setAttribute("aria-pressed", String(control.dataset.language === language)));
    addMessage(copy[language].changed);
    触发回复提醒();
    entries.scrollTop = entries.scrollHeight;
  }

  function menu() {
    const bubble = addMessage(copy[language].menu);
    const actions = document.createElement("div");
    actions.className = "rb-local-choices";
    const controls = [["vi", "Tiếng Việt"], ["en", "English"]].map(([code, name]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.language = code;
      button.textContent = name;
      button.setAttribute("aria-pressed", String(code === language));
      button.onclick = () => choose(code, controls);
      actions.appendChild(button);
      return button;
    });
    bubble.appendChild(actions);
    const performance = document.createElement("div");
    performance.className = "rb-local-choices rb-local-perf-choices";
    for (const field of ["lowPower", "dataSaver"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.perfMenu = field;
      paintPerfButton(button);
      button.onclick = () => {
        const next = prefs[field] !== true;
        if (!customize({ [field]: next })) {
          addMessage(extra[language].error);
        } else {
          const labels = perfLabels[language];
          addMessage(labels.toggled(labels[field], next));
        }
        entries.scrollTop = entries.scrollHeight;
      };
      performance.appendChild(button);
    }
    const infoBtn = document.createElement("button");
    infoBtn.type = "button";
    infoBtn.textContent = perfLabels[language].info;
    infoBtn.onclick = () => {
      addMessage(获取系统与软件信息());
      entries.scrollTop = entries.scrollHeight;
    };
    performance.appendChild(infoBtn);
    const updBtn = document.createElement("button");
    updBtn.type = "button";
    updBtn.textContent = language === "en" ? "Update (GitHub)" : "Cập nhật (GitHub)";
    updBtn.onclick = () => { 检查在线更新(false); };
    performance.appendChild(updBtn);
    bubble.appendChild(performance);
  }

  let updating = false;
  function 构建更新卡片() {
    const b = addMessage("");
    const card = document.createElement("div");
    card.className = "rb-upd-card";
    b.replaceChildren(card);
    entries.scrollTop = entries.scrollHeight;
    return card;
  }

  async function 执行在线更新(targetCard) {
    if (updating) return;
    const api = window.rbUpdater;
    const card = targetCard || 构建更新卡片();
    if (!api || typeof api.apply !== "function") {
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Trình cập nhật ruaxbonz</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối cập nhật (rbUpdater). Hãy mở bản mới nhất.</div>';
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    updating = true;
    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">Đang cập nhật Zalo ruaxbonz</span><span class="rb-upd-badge" data-new="1"><i></i>Đang tải</span></div>' +
      '<div class="rb-upd-prog-box">' +
        '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-step>Đang kết nối GitHub…</span></div><span class="rb-upd-pct" data-pct>5%</span></div>' +
        '<div class="rb-upd-track"><div class="rb-upd-bar" data-bar style="width:5%"></div></div>' +
      '</div>';
    entries.scrollTop = entries.scrollHeight;

    const stepEl = card.querySelector("[data-step]");
    const pctEl = card.querySelector("[data-pct]");
    const barEl = card.querySelector("[data-bar]");
    const unsub = typeof api.onProgress === "function"
      ? api.onProgress((info) => {
          const p = Math.max(0, Math.min(100, Number(info && info.pct) || 0));
          if (pctEl) pctEl.textContent = p + "%";
          if (barEl) barEl.style.width = p + "%";
          if (stepEl && info && info.label) stepEl.textContent = info.label;
          entries.scrollTop = entries.scrollHeight;
        })
      : () => {};

    try {
      const res = await api.apply();
      if (!res || !res.ok) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Cập nhật thất bại</span></div>' +
          '<div class="rb-upd-ask">Lỗi: ' + String(res && res.error ? res.error : "Không rõ nguyên nhân").replace(/[<>&"]/g, "") + '</div>';
      } else {
        if (pctEl) pctEl.textContent = "100%";
        if (barEl) barEl.style.width = "100%";
        if (stepEl) stepEl.textContent = "Đã tải xong bản " + (res.version || "mới") + " (" + (res.count || 0) + " tệp). Đang tắt Zalo để áp dụng và tự khởi động lại…";
      }
    } catch (err) {
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">Cập nhật thất bại</span></div>' +
        '<div class="rb-upd-ask">Lỗi: ' + String(err && err.message ? err.message : err).replace(/[<>&"]/g, "") + '</div>';
    } finally {
      try { unsub(); } catch {}
      updating = false;
      entries.scrollTop = entries.scrollHeight;
    }
  }

  async function 检查在线更新() {
    const api = window.rbUpdater;
    const card = 构建更新卡片();
    if (!api || typeof api.check !== "function") {
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Trình cập nhật ruaxbonz</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối cập nhật (rbUpdater). Hãy khởi động lại Zalo sau khi vá.</div>';
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">Trình cập nhật ruaxbonz</span><span class="rb-upd-badge" data-new="1"><i></i>GitHub</span></div>' +
      '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step">Đang kiểm tra phiên bản trên GitHub…</span></div></div>';
    entries.scrollTop = entries.scrollHeight;

    try {
      const res = await api.check();
      if (!res || !res.ok) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Không kiểm tra được GitHub</span></div>' +
          '<div class="rb-upd-ask">' + String(res && res.error ? res.error : "Lỗi kết nối mạng").replace(/[<>&"]/g, "") + '</div>';
        entries.scrollTop = entries.scrollHeight;
        return;
      }
      const cur = String((res.local && res.local.version) || "25.2.2").replace(/[<>&"]/g, "");
      const rem = String((res.remote && res.remote.version) || "latest").replace(/[<>&"]/g, "");
      const notesArr = Array.isArray(res.remote && res.remote.changelog) ? res.remote.changelog : [];
      const notesHtml = notesArr.length
        ? '<div class="rb-upd-notes">' + notesArr.map((n) => "• " + String(n).replace(/[<>&"]/g, "")).join("<br>") + '</div>'
        : "";
      const hasNew = Boolean(res.hasUpdate);
      const askText = hasNew
        ? "Đã có phiên bản mới trên GitHub. Bạn có muốn tải và cập nhật Zalo ngay không?"
        : "Bạn đang dùng phiên bản mới nhất. Bạn có muốn tải lại và cập nhật lại không?";

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<span class="rb-upd-title">ruaxbonz.com · Cập nhật</span>' +
          '<span class="rb-upd-badge" data-new="' + (hasNew ? "1" : "0") + '"><i></i>' + (hasNew ? "Có bản mới" : "Đã mới nhất") + '</span>' +
        '</div>' +
        '<div class="rb-upd-grid">' +
          '<div class="rb-upd-cell"><span>Hiện tại</span><strong>' + cur + '</strong></div>' +
          '<div class="rb-upd-cell"><span>GitHub</span><strong>' + rem + '</strong></div>' +
        '</div>' +
        notesHtml +
        '<div class="rb-upd-ask">' + askText + '</div>' +
        '<div class="rb-upd-actions">' +
          '<button type="button" class="rb-upd-yes">' + (hasNew ? "Cập nhật ngay" : "Có, cập nhật lại") + '</button>' +
          '<button type="button" class="rb-upd-no">' + (hasNew ? "Để sau" : "Không, hủy") + '</button>' +
        '</div>';

      const yesBtn = card.querySelector(".rb-upd-yes");
      const noBtn = card.querySelector(".rb-upd-no");
      if (yesBtn) yesBtn.onclick = () => { 执行在线更新(card); };
      if (noBtn) {
        noBtn.onclick = () => {
          const act = card.querySelector(".rb-upd-actions");
          if (act) act.remove();
          const ask = card.querySelector(".rb-upd-ask");
          if (ask) ask.textContent = "Đã hủy cập nhật. Gõ /capnhat bất cứ lúc nào để kiểm tra lại.";
        };
      }
      entries.scrollTop = entries.scrollHeight;
    } catch (err) {
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">Lỗi kiểm tra cập nhật</span></div>' +
        '<div class="rb-upd-ask">' + String(err && err.message ? err.message : err).replace(/[<>&"]/g, "") + '</div>';
      entries.scrollTop = entries.scrollHeight;
    }
  }

  async function 显示更新完成提示() {
    const api = window.rbUpdater;
    if (!api || typeof api.consumeResult !== "function") return;
    try {
      const done = await api.consumeResult();
      if (!done || !done.version) return;
      const ver = String(done.version).replace(/[<>&"]/g, "");
      const oldVer = String(done.oldVersion || "").replace(/[<>&"]/g, "");
      const notes = Array.isArray(done.changelog) ? done.changelog : [];
      const toast = document.createElement("div");
      toast.className = "rb-upd-toast";
      toast.innerHTML =
        '<div class="rb-upd-toast-head"><strong>✓ Cập nhật Zalo thành công!</strong><button type="button" class="rb-upd-toast-close">Đóng</button></div>' +
        '<div>Đã kích hoạt bản <b>' + ver + '</b>' + (oldVer && oldVer !== ver ? ' (từ ' + oldVer + ')' : '') + ' · Mọi thay đổi đã áp dụng vào Zalo.</div>' +
        (notes.length ? '<div style="font-size:12px;color:rgba(203,213,225,0.86)">' + notes.map((n) => "• " + String(n).replace(/[<>&"]/g, "")).join("<br>") + '</div>' : '');
      toast.querySelector(".rb-upd-toast-close").onclick = () => toast.remove();
      document.body.appendChild(toast);
      setTimeout(() => { if (toast.isConnected) toast.remove(); }, 12000);

      const card = 构建更新卡片();
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">Cập nhật Zalo thành công</span><span class="rb-upd-badge" data-new="0"><i></i>Đã kích hoạt</span></div>' +
        '<div class="rb-upd-ask">Zalo đã khởi động lại và áp dụng bản <b>' + ver + '</b> thành công.</div>' +
        (notes.length ? '<div class="rb-upd-notes">' + notes.map((n) => "• " + String(n).replace(/[<>&"]/g, "")).join("<br>") + '</div>' : '');
    } catch {}
  }
  setTimeout(显示更新完成提示, 1800);

  function position() {
    if (!sidebar?.isConnected) return;
    const bounds = sidebar.getBoundingClientRect();
    const onboarding = document.querySelector(".chat-onboard");
    const top = onboarding?.getBoundingClientRect().top || 25;
    pane.style.left = Math.max(0, Math.min(bounds.right, window.innerWidth - 220)) + "px";
    pane.style.top = Math.max(0, Math.min(52, top)) + "px";
  }

  function close(focus) {
    pane.hidden = true;
    row.setAttribute("aria-expanded", "false");
    if (focus && row.isConnected) row.focus();
  }

  row.onclick = () => {
    position();
    pane.hidden = false;
    row.setAttribute("aria-expanded", "true");
    input.focus();
  };
  select("[data-close]").onclick = () => close(true);
  select("[data-settings]").onclick = () => {
    custom.hidden = !custom.hidden;
    select("[data-settings]").setAttribute("aria-expanded", String(!custom.hidden));
  };
  function customize(changes, message = "saved") {
    if (!persist(changes)) {
      feedback.textContent = extra[language].error;
      return false;
    }
    translate();
    feedback.textContent = extra[language][message];
    return true;
  }
  select("[data-name-form]").onsubmit = (event) => {
    event.preventDefault();
    event.stopPropagation();
    customize({ name: nameInput.value.trim() });
  };
  custom.querySelectorAll("[data-perf]").forEach((control) => {
    control.onchange = () => {
      customize({ [control.dataset.perf]: control.checked });
      control.checked = prefs[control.dataset.perf] === true;
    };
  });
  select("[data-prune]").onchange = (event) => {
    if (persist({ prune: event.target.checked })) 清理旧消息();
    else {
      event.target.checked = prefs.prune === true;
      feedback.textContent = extra[language].error;
    }
  };
  select("[data-clear]").onclick = () => {
    if (!window.confirm(extra[language].confirm)) return;
    entries.replaceChildren();
    addMessage(copy[language].welcome);
  };
  select('input[type="color"]').onchange = (event) => customize({ color: event.target.value, backgroundMode: "color" });
  custom.querySelectorAll("[data-remove]").forEach((button) => {
    button.onclick = () => {
      const field = button.dataset.remove;
      imageRequests[field] = (imageRequests[field] || 0) + 1;
      customize(field === "color" ? { color: "", backgroundMode: "image" } : { [field]: "" });
    };
  });
  const imageRequests = {};
  async function 压缩图片(file, field) {
    const image = await createImageBitmap(file);
    try {
      const limit = field === "avatar" ? 256 : 1440;
      const ratio = Math.min(1, limit / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * ratio));
      canvas.height = Math.max(1, Math.round(image.height * ratio));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", .83);
    } finally {
      image.close();
    }
  }
  custom.querySelectorAll("[data-image]").forEach((picker) => {
    picker.onchange = async () => {
      const file = picker.files[0];
      picker.value = "";
      if (!file) return;
      const field = picker.dataset.image;
      const request = imageRequests[field] = (imageRequests[field] || 0) + 1;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 30 * 1024 * 1024) {
        feedback.textContent = extra[language].file;
        return;
      }
      feedback.textContent = extra[language].loading;
      try {
        const image = await 压缩图片(file, field);
        if (imageRequests[field] !== request) return;
        const changes = { [field]: image };
        if (field === "background") changes.backgroundMode = "image";
        customize(changes, field + "Saved");
      } catch {
        if (imageRequests[field] === request) feedback.textContent = extra[language].decodeError;
      }
    };
  });
  select("[data-compose]").onsubmit = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    addMessage(text, "self");
    const command = text.toLowerCase();
    if (command === "/menu") menu();
    else if (command === "/turbo") {
      const next = prefs.lowPower !== true;
      if (customize({ lowPower: next })) {
        const labels = perfLabels[language];
        addMessage(labels.toggled(labels.lowPower, next));
      } else {
        addMessage(extra[language].error);
      }
    } else if (command === "/perf") {
      const state = window.__rbLocalPerformanceState?.() || { turbo: prefs.lowPower === true, mediaDefer: prefs.lowPower === true || prefs.dataSaver === true, tunedMedia: 0, parkedVideos: 0 };
      addMessage(perfLabels[language].status(state));
    } else if (command === "/info") {
      addMessage(获取系统与软件信息());
    } else if (command === "/capnhat" || command === "capnhat" || command === "/update" || command === "/capnhat check" || command === "/checkupdate") {
      检查在线更新();
    } else addMessage(copy[language].help);
    触发回复提醒();
    entries.scrollTop = entries.scrollHeight;
    input.focus();
  };
  pane.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") close(true);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!pane.hidden && !pane.contains(event.target) && !row.contains(event.target)) close(false);
  }, true);
  window.addEventListener("resize", () => { if (!row.isConnected) mount(); position(); });
  document.body.appendChild(pane);
  translate();
  addMessage(copy[language].welcome);

  function mount() {
    const search = document.getElementById("contact-search");
    if (!search || !search.getClientRects().length) return;
    const conversation = Array.from(document.querySelectorAll(".conv-item")).find((item) => {
      const bounds = item.getBoundingClientRect();
      const searchBounds = search.getBoundingClientRect();
      return bounds.width && bounds.height && bounds.right > searchBounds.left &&
        bounds.left < searchBounds.right && bounds.top >= searchBounds.bottom;
    });

    let listBranch = conversation;
    while (listBranch?.parentElement && !listBranch.parentElement.contains(search)) {
      listBranch = listBranch.parentElement;
    }
    if (listBranch?.parentElement && listBranch.parentElement !== document.body) {
      sidebar = listBranch.parentElement;
      listBranch.before(row);
    } else {
      const searchBar = search.parentElement;
      sidebar = searchBar.parentElement;
      searchBar.after(row);
    }
    position();
  }
  mount();
  let mountTimer = 0;
  new MutationObserver(() => {
    if (row.isConnected || mountTimer) return;
    mountTimer = setTimeout(() => { mountTimer = 0; if (!row.isConnected) mount(); }, 400);
  }).observe(document.body, { childList: true, subtree: true });
  let scanTimer;
  let initialized = false;
  let lastChime = 0;
  const signatures = new Map();
  const fresh = /^(?:vài giây|vừa xong|just now|a few seconds|now|[0-9]{1,2}\s*(?:giây|seconds?(?: ago)?))$/i;

  function 扫描新消息() {

    if (document.hidden) return;
    const search = document.getElementById("contact-search");
    if (!search) { initialized = false; return; }
    const searchBounds = search.getBoundingClientRect();
    let incoming = null;
    let sawList = false;
    for (const item of document.querySelectorAll(".conv-item")) {
      const title = item.querySelector(".conv-item-title__name")?.textContent.trim();
      const preview = item.querySelector(".conv-message");
      if (!title || !preview) continue;
      const text = preview.textContent.trim();
      const unread = preview.classList.contains("unread");
      const signature = text + "\n" + String(unread);
      const id = item.dataset.convId || item.dataset.threadId || title;
      const previous = signatures.get(id);

      if (previous === signature) continue;
      const bounds = item.getBoundingClientRect();
      if (!bounds.width || bounds.right <= searchBounds.left || bounds.left >= searchBounds.right) {
        signatures.set(id, signature);
        continue;
      }
      sawList = true;
      signatures.set(id, signature);
      if (!initialized || !unread || !text || incoming) continue;
      if (/^(?:Bạn|You)\s*:/i.test(text) ||
          item.querySelector(".conv__mute, .rb-mute-badge")) continue;
      const time = item.querySelector(".conv-item-title__more")?.textContent.trim() || "";
      if (previous === undefined && !fresh.test(time)) continue;
      const avatar = item.querySelector(".conv-item__avatar img")?.src || "";
      incoming = {
        sender: title,
        preview: text,
        unread: "",
        avatar: /^(?:https?:|blob:|data:image\/)/i.test(avatar) && !/["<>]/.test(avatar) ? avatar : "",
        open() {
          const matches = Array.from(document.querySelectorAll(".conv-item")).filter((candidate) => {
            const candidateTitle = candidate.querySelector(".conv-item-title__name")?.textContent.trim();
            return (candidate.dataset.convId || candidate.dataset.threadId || candidateTitle) === id;
          });
          if (matches.includes(item)) item.click();
          else if (matches.length === 1) matches[0].click();
        },
      };
    }
    if (signatures.size > 1200) signatures.delete(signatures.keys().next().value);
    if (sawList) initialized = true;
    if (incoming) {
      window.__rbIslandIncoming = incoming;
      window.dispatchEvent(new Event("rb-island-incoming"));
    }
    if (incoming && Date.now() - lastChime > 550) {
      lastChime = Date.now();
      播放提示音();
    }
  }

  function 唤醒提示音() {
    if (audioContext?.state === "running") return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext ||= new Audio();
      audioContext.resume().catch(() => {});
    } catch {}
  }

  document.addEventListener("pointerdown", 唤醒提示音, { capture: true, passive: true });
  document.addEventListener("keydown", 唤醒提示音, true);
  扫描新消息();
  new MutationObserver((changes) => {
    if (document.hidden || scanTimer) return;
    const hasSidebar = Boolean(sidebar?.isConnected);
    const relevant = changes.some((change) => {
      const target = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      if (!target) return false;
      if (hasSidebar && !sidebar.contains(target)) return false;
      if (target.closest(".conv-item")) return true;
      for (let i = 0; i < change.addedNodes.length; i++) {
        const node = change.addedNodes[i];
        if (node.nodeType === 1 && (node.matches(".conv-item") || node.querySelector(".conv-item"))) return true;
      }
      return false;
    });
    if (!relevant) return;
    scanTimer = setTimeout(() => { scanTimer = 0; 扫描新消息(); }, prefs.lowPower ? 1200 : 180);
  }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) 扫描新消息(); });
})();
