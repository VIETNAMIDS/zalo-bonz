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
  row.innerHTML = '<span class="rb-local-avatar" aria-hidden="true">B</span><span class="rb-local-thread-text"><strong></strong><small></small></span><span class="rb-local-ubadge" hidden>Mới</span>';
  const pane = document.createElement("section");
  pane.id = "rb-local-chat-pane";
  pane.className = "rb-local-chat-pane";
  pane.hidden = true;
  pane.setAttribute("aria-labelledby", "rb-local-chat-title");
  pane.innerHTML = `
    <header><span class="rb-local-avatar" aria-hidden="true">B</span>
      <div><h2 id="rb-local-chat-title"></h2><p></p></div>
      <button type="button" class="rb-hdr-upd" data-upd-alert hidden></button><button type="button" data-settings aria-expanded="false" aria-controls="rb-local-custom"></button><button type="button" data-close></button>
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
  const 获取系统与软件信息 = () => (window.__rbSysInfo ? window.__rbSysInfo({ prefs, language }) : "");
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
  function addBack(bubble) {
    if (!bubble || bubble.querySelector(".rb-back-row")) return bubble;
    const w = document.createElement("div"); w.className = "rb-back-row";
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "rb-back-btn";
    btn.textContent = "← Quay trở về";
    btn.onclick = () => { __rbBack(); };
    w.appendChild(btn); bubble.appendChild(w);
    return bubble;
  }
  const 清屏 = () => { entries.replaceChildren(); };
  function choose(next, controls) {
    while (entries.children.length > 1) entries.lastElementChild.remove();
    let changed = false;
    try { changed = applyZaloLanguage(next); } catch {}
    if (!changed) {
      addBack(addMessage(extra[language].native));
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    language = next;
    persist({ language });
    translate();
    controls.forEach((control) => control.setAttribute("aria-pressed", String(control.dataset.language === language)));
    addBack(addMessage(copy[language].changed));
    触发回复提醒();
    entries.scrollTop = entries.scrollHeight;
  }
  function menu() {
    清屏();
    const bubble = addMessage("");
    const card = document.createElement("div");
    card.className = "rb-menu-card";
    bubble.replaceChildren(card);
    const head = document.createElement("div");
    head.className = "rb-upd-head";
    head.innerHTML = '<span class="rb-upd-title">ruaxbonz.com · Trung tâm điều khiển</span><span class="rb-upd-badge" data-new="0"><i></i>Apple Glass</span>';
    card.appendChild(head);

    const secLang = document.createElement("div");
    secLang.className = "rb-menu-sec";
    secLang.innerHTML = '<div class="rb-menu-lbl">' + (language === "en" ? "Language" : "Ngôn ngữ giao diện") + '</div>';
    const langRow = document.createElement("div");
    langRow.className = "rb-menu-row";
    const controls = [["vi", "Tiếng Việt"], ["en", "English"]].map(([code, name]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.language = code;
      button.textContent = name;
      button.setAttribute("aria-pressed", String(code === language));
      button.onclick = () => choose(code, controls);
      langRow.appendChild(button);
      return button;
    });
    secLang.appendChild(langRow);
    card.appendChild(secLang);

    const secPerf = document.createElement("div");
    secPerf.className = "rb-menu-sec";
    secPerf.innerHTML = '<div class="rb-menu-lbl">' + (language === "en" ? "Performance & Optimization" : "Tối ưu & Hiệu năng") + '</div>';
    const perfRow = document.createElement("div");
    perfRow.className = "rb-menu-row";
    for (const field of ["lowPower", "dataSaver"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.perfMenu = field;
      paintPerfButton(button);
      button.onclick = () => {
        while (entries.children.length > 1) entries.lastElementChild.remove();
        const next = prefs[field] !== true;
        if (!customize({ [field]: next })) {
          addBack(addMessage(extra[language].error));
        } else {
          const labels = perfLabels[language];
          addBack(addMessage(labels.toggled(labels[field], next) + (field === "lowPower" && next ? " · Đã tắt hiệu ứng nặng & dọn cache RAM." : "")));
        }
        entries.scrollTop = entries.scrollHeight;
      };
      perfRow.appendChild(button);
    }
    secPerf.appendChild(perfRow);
    card.appendChild(secPerf);

    const secTools = document.createElement("div");
    secTools.className = "rb-menu-sec";
    secTools.innerHTML = '<div class="rb-menu-lbl">' + (language === "en" ? "System & Updates" : "Hệ thống & Cập nhật") + '</div>';
    const toolsRow = document.createElement("div");
    toolsRow.className = "rb-menu-row";
    const en = language === "en";
    for (const [lbl, act, full] of [
      [perfLabels[language].info, () => __rbUpd && __rbUpd.渲染系统信息卡片({ prefs, language })],
      [en ? "Update (GitHub)" : "Cập nhật (GitHub)", 检查在线更新],
      [en ? "Speedtest (/speed)" : "Đo tốc độ (/speed)", 运行测速],
      [en ? "Clean PC (/clean)" : "Dọn dẹp (/clean)", 运行清理],
      [en ? "Account Settings (setting account)" : "Cài đặt tài khoản (setting account)", 运行设置],
      [en ? "Resources (/tainguyen)" : "Tài nguyên (/tainguyen)", () => __rbRes && __rbRes.renderTainguyen()],
      [en ? "AI Assistant (/ai)" : "Trợ lý AI (/ai)", () => __rbAi && __rbAi.renderAi()],
      [en ? "Help & Support (/help)" : "Hỗ trợ & Báo lỗi (/help)", 运行帮助],
    ]) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = lbl;
      if (full) b.style.gridColumn = "1 / -1";
      b.onclick = () => { 清屏(); act(); };
      toolsRow.appendChild(b);
    }
    secTools.appendChild(toolsRow);
    card.appendChild(secTools);
  }
  const __rbBack = () => { menu(); entries.scrollTop = entries.scrollHeight; };
  const __rbUpd = window.__rbInitUpdaterUi ? window.__rbInitUpdaterUi({ addMessage, entries, onBack: __rbBack, getLang: () => language, onOpenBot: () => { position(); pane.hidden = false; row.setAttribute("aria-expanded", "true"); }, onNotify: (t, v) => { 触发回复提醒(t); if (v) { row.querySelector(".rb-local-ubadge")?.removeAttribute("hidden"); const sm = row.querySelector("small"); if (sm) sm.textContent = "Có bản mới " + v + " · Bấm cập nhật"; const hb = select("[data-upd-alert]"); if (hb) { hb.hidden = false; hb.innerHTML = "<i></i>Bản mới"; hb.onclick = () => { 清屏(); __rbUpd && __rbUpd.showPendingUpdate(false); }; } } } }) : null;
  const __rbSpd = window.__rbInitSpeedUi ? window.__rbInitSpeedUi({ addMessage, entries, onBack: __rbBack, getLang: () => language }) : null;
  const __rbCln = window.__rbInitCleanUi ? window.__rbInitCleanUi({ addMessage, entries, onBack: __rbBack, getLang: () => language, onNotify: (t) => 触发回复提醒(t) }) : null;
  const __rbSet = window.__rbInitSettingUi ? window.__rbInitSettingUi({ addMessage, entries, onBack: __rbBack, onSyncLang: (n) => { language = n; persist({ language: n }); translate(); }, onNotify: (t) => 触发回复提醒(t) }) : null;
  const __rbRes = window.__rbInitResourcesUi ? window.__rbInitResourcesUi({ addMessage, entries, onBack: __rbBack, onOpenAi: (c) => __rbAi && __rbAi.renderAi(c), onNotify: (t) => 触发回复提醒(t) }) : null;
  const __rbAi = window.__rbInitAiUi ? window.__rbInitAiUi({ addMessage, entries, onBack: __rbBack, onOpenResources: (c) => __rbRes && __rbRes.renderTainguyen(c), onNotify: (t) => 触发回复提醒(t) }) : null;
  const 检查在线更新 = () => { if (__rbUpd) __rbUpd.检查在线更新(); };
  const 运行测速 = () => { if (__rbSpd) __rbSpd.运行测速(); };
  const 运行清理 = () => { if (__rbCln) __rbCln.renderCleanMenu(); };
  const 运行设置 = () => { if (__rbSet) __rbSet.renderSettingAccount(); };
  const 运行帮助 = () => { if (window.__rbShowHelpCard) window.__rbShowHelpCard({ addMessage, entries, onBack: __rbBack }); };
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
    清屏();
    addMessage(text, "self");
    const command = text.toLowerCase();
    if (command === "/menu") menu();
    else if (command === "/turbo") {
      const next = prefs.lowPower !== true;
      if (customize({ lowPower: next })) {
        const labels = perfLabels[language];
        addBack(addMessage(labels.toggled(labels.lowPower, next)));
      } else {
        addBack(addMessage(extra[language].error));
      }
    } else if (command === "/perf") {
      const state = window.__rbLocalPerformanceState?.() || { turbo: prefs.lowPower === true, mediaDefer: prefs.lowPower === true || prefs.dataSaver === true, tunedMedia: 0, parkedVideos: 0 };
      addBack(addMessage(perfLabels[language].status(state)));
    } else if (command === "/info") {
      if (__rbUpd) __rbUpd.渲染系统信息卡片({ prefs, language });
    } else if (/^\/?(?:capnhat(?:\s+check)?|update|checkupdate)$/.test(command)) 检查在线更新();
    else if (/^\/?speed(?:test)?$/.test(command)) 运行测速();
    else if (/^\/?clean$/.test(command)) 运行清理();
    else if (/^\/?(?:setting(?:\s+account)?|account|caidat)$/.test(command)) 运行设置();
    else if (/^\/?(?:tainguyen|resources|9router|models?)$/.test(command)) { if (__rbRes) __rbRes.renderTainguyen(); }
    else if (/^\/?(?:ai|ask)$/.test(command)) { if (__rbAi) __rbAi.renderAi(); }
    else if (/^\/?(?:help|hotro|support)$/.test(command)) 运行帮助();
    else addBack(addMessage(copy[language].help));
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
  if (window.__rbInitScanner) window.__rbInitScanner({ prefs, getSidebar: () => sidebar, 播放提示音, getAudioCtx: () => audioContext, setAudioCtx: (v) => { audioContext = v; } });
})();