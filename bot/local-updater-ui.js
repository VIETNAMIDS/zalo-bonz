(() => {
  window.__rbInitUpdaterUi = function (ctx) {
    const { addMessage, entries, onBack, getLang, onNotify, onOpenBot } = ctx;
    if (!document.getElementById("rb-upd-toast-css")) {
      const st = document.createElement("style"); st.id = "rb-upd-toast-css";
      st.textContent = `.rb-local-ubadge{margin-left:auto;padding:2px 7px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;letter-spacing:.2px;box-shadow:0 0 10px rgba(239,68,68,.55);flex-shrink:0}.rb-hdr-upd{margin-right:6px;padding:4px 9px!important;border-radius:999px!important;border:1px solid rgba(56,189,248,.45)!important;background:rgba(10,132,255,.22)!important;color:#bae6fd!important;font-size:11px!important;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px}.rb-hdr-upd[hidden],.rb-local-ubadge[hidden]{display:none!important}.rb-hdr-upd i{width:6px;height:6px;border-radius:50%;background:#38bdf8}.rb-upd-toast{position:fixed;top:46px;right:18px;width:332px;z-index:2147483000;padding:13px 14px;border-radius:14px;background:rgba(15,21,34,.92);backdrop-filter:blur(22px) saturate(165%);-webkit-backdrop-filter:blur(22px) saturate(165%);border:1px solid rgba(56,189,248,.34);box-shadow:0 18px 42px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.14);color:#f8fafc;font-family:inherit;animation:rb-cln-pop .24s ease-out}.rb-upd-toast-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.rb-upd-toast-top b{font-size:12.5px;color:#f8fafc}.rb-upd-toast-x{background:transparent!important;border:0!important;color:#94a3b8!important;font-size:15px!important;cursor:pointer;padding:0 4px!important;line-height:1}.rb-upd-toast-meta{font-size:11px;color:rgba(148,163,184,.9);margin-top:4px;line-height:1.45}.rb-upd-toast-acts{display:flex;gap:7px;margin-top:9px}.rb-upd-toast-acts button{flex:1;min-height:29px!important;border-radius:8px!important;font-size:11.5px!important;font-weight:600;cursor:pointer}.rb-upd-t-go{border:0!important;background:#0a84ff!important;color:#fff!important}.rb-upd-t-view{border:1px solid rgba(255,255,255,.15)!important;background:rgba(255,255,255,.07)!important;color:#e2e8f0!important}`;
      document.head.appendChild(st);
    }
    const escHtml = (v) => String(v ?? "").replace(/[<>&"]/g, "");
    const fmtBytes = (b) => { const n = Number(b) || 0; return n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : (n > 0 ? n + " B" : "~150 KB"); };
    const fmtDate = (iso) => {
      if (!iso) return "Hôm nay";
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso).slice(0, 16);
      return d.toLocaleString("vi-VN", { hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    };
    const macDiskSvg = (dp, i) => {
      const led = dp >= 80 ? "#f59e0b" : "#30d158";
      return `<svg viewBox="0 0 36 36"><defs>` +
        `<linearGradient id="rbMacT${i}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="48%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>` +
        `<linearGradient id="rbMacF${i}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#94a3b8"/><stop offset="45%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>` +
        `</defs>` +
        `<path d="M7.5 6.5Q8 4.5 10.5 4.5H25.5Q28 4.5 28.5 6.5L32.4 22.8Q32.7 24.2 31 24.2H5Q3.3 24.2 3.6 22.8Z" fill="url(#rbMacT${i})" stroke="rgba(255,255,255,0.65)" stroke-width="0.6"/>` +
        `<path d="M10.5 4.8H18.5L12.5 23.6H6Z" fill="rgba(255,255,255,0.28)"/>` +
        `<g transform="translate(13.4,7.4) scale(0.38)" fill="#475569" opacity="0.62"><path d="M14.9 4.5c.6-.7 1-1.7.9-2.7-.9.1-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"/><path d="M17.3 12.6c0-2 1.6-2.9 1.7-3-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7s-1.6-.7-2.6-.7c-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2.1 2.5 2 1 0 1.4-.7 2.6-.7s1.5.7 2.6.7 1.8-1 2.5-2c.8-1.1 1.1-2.2 1.1-2.3 0-.1-2.2-.8-2.2-3.1z"/></g>` +
        `<rect x="3.5" y="22.4" width="29" height="8.2" rx="2.5" fill="url(#rbMacF${i})" stroke="rgba(255,255,255,0.28)" stroke-width="0.5"/>` +
        `<rect x="6.5" y="26.1" width="16" height="1.5" rx="0.75" fill="#0f172a" opacity="0.68"/>` +
        `<circle cx="28" cy="26.8" r="1.4" fill="${led}"/><circle cx="28" cy="26.8" r="2.8" fill="${led}" opacity="0.28"/></svg>`;
    };
    const addBack = (el) => {
      if (typeof onBack !== "function" || !el || el.querySelector(".rb-back-row")) return;
      const w = document.createElement("div"); w.className = "rb-back-row";
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "rb-back-btn";
      btn.textContent = getLang && getLang() === "en" ? "← Back to Menu" : "← Quay trở về";
      btn.onclick = () => onBack(); w.appendChild(btn); el.appendChild(w);
    };
  let updating = false;
  function 构建更新卡片() {
    const b = addMessage("");
    const card = document.createElement("div");
    card.className = "rb-upd-card";
    b.replaceChildren(card);
    entries.scrollTop = entries.scrollHeight;
    return card;
  }

  function 写入日志(logBox, startTs, msg) {
    if (!logBox) return;
    const sec = Math.max(0, Math.floor((Date.now() - startTs) / 1000));
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    const row = document.createElement("div");
    row.innerHTML = "<b>[" + mm + ":" + ss + "]</b> " + String(msg).replace(/[<>&"]/g, "");
    logBox.appendChild(row);
    logBox.scrollTop = logBox.scrollHeight;
    entries.scrollTop = entries.scrollHeight;
  }

  async function 执行在线更新(targetCard) {
    if (updating) return;
    const api = window.rbUpdater;
    const card = targetCard || 构建更新卡片();
    if (!api || typeof api.apply !== "function") {
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Trình cập nhật ruaxbonz</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối cập nhật (rbUpdater). Hãy mở bản mới nhất.</div>';
      addBack(card);
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    updating = true;
    const startTs = Date.now();
    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">Đang cập nhật Zalo ruaxbonz (~2 phút)</span><span class="rb-upd-badge" data-new="1"><i></i>Đang tải</span></div>' +
      '<div class="rb-upd-prog-box">' +
        '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-step>Đang khởi tạo trình tải…</span></div><span class="rb-upd-pct" data-pct>2%</span></div>' +
        '<div class="rb-upd-track"><div class="rb-upd-bar" data-bar style="width:2%"></div></div>' +
      '</div>' +
      '<div class="rb-upd-log" data-log></div>';
    entries.scrollTop = entries.scrollHeight;

    const stepEl = card.querySelector("[data-step]");
    const pctEl = card.querySelector("[data-pct]");
    const barEl = card.querySelector("[data-bar]");
    const logEl = card.querySelector("[data-log]");
    写入日志(logEl, startTs, "Bắt đầu quá trình cập nhật (dự kiến ~2 phút)…");

    const unsub = typeof api.onProgress === "function"
      ? api.onProgress((info) => {
          const p = Math.max(0, Math.min(100, Number(info && info.pct) || 0));
          if (pctEl) pctEl.textContent = p + "%";
          if (barEl) barEl.style.width = p + "%";
          if (stepEl && info && info.label) stepEl.textContent = info.label;
          if (info && info.label) 写入日志(logEl, startTs, info.label);
        })
      : () => {};

    try {
      const res = await api.apply();
      if (!res || !res.ok) {
        写入日志(logEl, startTs, "Lỗi: " + String(res && res.error ? res.error : "Không rõ nguyên nhân"));
        if (stepEl) stepEl.textContent = "Cập nhật thất bại!";
      } else {
        if (pctEl) pctEl.textContent = "100%";
        if (barEl) barEl.style.width = "100%";
        const doneMsg = "Đã tải xong bản " + (res.version || "mới") + " (" + (res.count || 0) + " tệp). Đang tắt Zalo để áp dụng và tự khởi động lại…";
        if (stepEl) stepEl.textContent = doneMsg;
        写入日志(logEl, startTs, doneMsg);
      }
    } catch (err) {
      写入日志(logEl, startTs, "Lỗi: " + String(err && err.message ? err.message : err));
      if (stepEl) stepEl.textContent = "Cập nhật thất bại!";
    } finally {
      try { unsub(); } catch {}
      updating = false;
      addBack(card);
      entries.scrollTop = entries.scrollHeight;
    }
  }

  function 渲染更新提示(card, res, isAuto) {
    const cur = escHtml((res.local && res.local.version) || "25.2.2");
    const rem = escHtml((res.remote && res.remote.version) || "latest");
    const meta = res.meta || {};
    const notesArr = Array.isArray(res.remote && res.remote.changelog) ? res.remote.changelog : [];
    const notesHtml = notesArr.length ? '<div class="rb-upd-notes">' + notesArr.map((n) => "• " + escHtml(n)).join("<br>") + '</div>' : "";
    const hasNew = Boolean(res.hasUpdate);
    const dk = meta.disk || null;
    const drvStr = (meta.installDir || "Zalo PC") + (dk ? (" · Ổ " + dk.id + (dk.label ? " (" + dk.label + ")" : "") + " · Trống " + dk.freeGb + "/" + dk.totalGb + " GB") : "");
    const uid = "up" + Date.now();
    const askText = hasNew
      ? "Đã có phiên bản mới trên GitHub (~1-2 phút tải & cài). Bạn có muốn cập nhật ngay không?"
      : "Bạn đang ở bản mới nhất. Có muốn tải lại & cập nhật lại không?";

    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">' + (isAuto ? "Thông báo cập nhật mới" : "ruaxbonz · Cập nhật") + '</span><span class="rb-upd-badge" data-new="' + (hasNew ? "1" : "0") + '"><i></i>' + (hasNew ? "Có bản mới" : "Đã mới nhất") + '</span></div>' +
      '<div class="rb-upd-grid"><div class="rb-upd-cell"><span>Hiện tại</span><strong>' + cur + '</strong></div><div class="rb-upd-cell"><span>Mới nhất</span><strong>' + rem + '</strong></div></div>' +
      '<div class="rb-cln-mv-paths" style="margin:6px 0">' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Tác giả</span><span class="rb-mv-v">' + escHtml(meta.author || "ruaxbonz") + (meta.sha ? ' [' + escHtml(meta.sha) + ']' : '') + '</span></div>' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Ngày phát hành</span><span class="rb-mv-v">' + escHtml(fmtDate(meta.releaseDate || (res.remote && res.remote.buildDate))) + '</span></div>' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Dung lượng gói</span><span class="rb-mv-v">' + escHtml(fmtBytes(meta.totalBytes)) + (meta.fileCount ? (' · ' + meta.fileCount + ' tệp') : '') + '</span></div>' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Ổ đĩa cài đặt</span><span class="rb-mv-v"><span class="rb-cln-done-disk"><span class="rb-mv-disk">' + macDiskSvg(dk ? Number(dk.pct) || 40 : 40, uid) + '</span><span>' + escHtml(drvStr) + '</span></span></span></div>' +
      '</div>' +
      notesHtml +
      '<div class="rb-upd-ask">' + askText + '</div>' +
      '<div class="rb-upd-actions"><button type="button" class="rb-upd-yes">' + (hasNew ? "Cập nhật ngay" : "Có, cập nhật lại") + '</button><button type="button" class="rb-upd-no">' + (hasNew ? "Để sau" : "Không, hủy") + '</button></div>';

    const yesBtn = card.querySelector(".rb-upd-yes");
    const noBtn = card.querySelector(".rb-upd-no");
    if (yesBtn) yesBtn.onclick = () => { 执行在线更新(card); };
    if (noBtn) noBtn.onclick = () => {
      card.querySelector(".rb-upd-actions")?.remove();
      const ask = card.querySelector(".rb-upd-ask");
      if (ask) ask.textContent = "Đã giữ nguyên phiên bản hiện tại. Gõ /capnhat bất cứ lúc nào để cập nhật.";
    };
    addBack(card);
    entries.scrollTop = entries.scrollHeight;
  }

  async function 检查在线更新() {
    if (updating) return;
    const api = window.rbUpdater;
    const card = 构建更新卡片();
    if (!api || typeof api.check !== "function") {
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Trình cập nhật ruaxbonz</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối cập nhật (rbUpdater). Hãy khởi động lại Zalo sau khi vá.</div>';
      addBack(card);
      entries.scrollTop = entries.scrollHeight;
      return;
    }
    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">Đang kiểm tra phiên bản mới</span><span class="rb-upd-badge" data-new="1"><i></i>GitHub</span></div>' +
      '<div class="rb-upd-prog-box"><div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-cstep>Đang kiểm tra tác giả, ngày phát hành, dung lượng &amp; ổ đĩa…</span></div><span class="rb-upd-pct" data-cpct>35%</span></div><div class="rb-upd-track"><div class="rb-upd-bar" data-cbar style="width:35%"></div></div></div>';
    addBack(card);
    entries.scrollTop = entries.scrollHeight;
    try {
      const res = await api.check({ manual: true });
      if (!res || !res.ok) {
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Không kiểm tra được GitHub</span></div><div class="rb-upd-ask">' + escHtml(res && res.error ? res.error : "Lỗi kết nối mạng") + '</div>';
        addBack(card);
        return;
      }
      渲染更新提示(card, res, false);
    } catch (err) {
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Lỗi kiểm tra cập nhật</span></div><div class="rb-upd-ask">' + escHtml(err && err.message ? err.message : err) + '</div>';
      addBack(card);
    }
  }

  let notifiedVer = "", pendingRes = null;
  function showPendingUpdate(runNow) {
    if (!pendingRes) return 检查在线更新();
    if (typeof onOpenBot === "function") onOpenBot();
    const card = 构建更新卡片();
    if (runNow) { 渲染更新提示(card, pendingRes, true); 执行在线更新(card); }
    else 渲染更新提示(card, pendingRes, true);
  }
  function showUpdateToast(res) {
    document.querySelector(".rb-upd-toast")?.remove();
    const ver = escHtml((res.remote && res.remote.version) || "mới");
    const m = res.meta || {}, dk = m.disk;
    const t = document.createElement("div"); t.className = "rb-upd-toast";
    t.innerHTML =
      '<div class="rb-upd-toast-top"><b>Có bản cập nhật ' + ver + '</b><button type="button" class="rb-upd-toast-x">×</button></div>' +
      '<div class="rb-upd-toast-meta">Tác giả: ' + escHtml(m.author || "ruaxbonz") + ' · ' + escHtml(fmtDate(m.releaseDate || res.remote.buildDate)) + '<br>Gói: ' + escHtml(fmtBytes(m.totalBytes)) + (dk ? (' · Ổ ' + escHtml(dk.id) + ' trống ' + dk.freeGb + ' GB') : '') + '</div>' +
      '<div class="rb-upd-toast-acts"><button type="button" class="rb-upd-t-go">Cập nhật ngay</button><button type="button" class="rb-upd-t-view">Xem chi tiết</button></div>';
    t.querySelector(".rb-upd-toast-x").onclick = () => t.remove();
    t.querySelector(".rb-upd-t-go").onclick = () => { t.remove(); showPendingUpdate(true); };
    t.querySelector(".rb-upd-t-view").onclick = () => { t.remove(); showPendingUpdate(false); };
    document.body.appendChild(t);
  }
  async function tuDongKiemTraCapNhat() {
    if (updating || !window.rbUpdater || typeof window.rbUpdater.check !== "function") return;
    try {
      const res = await window.rbUpdater.check();
      if (!res || !res.ok || !res.hasUpdate || !res.remote || !res.remote.version) return;
      const ver = String(res.remote.version);
      pendingRes = res;
      if (notifiedVer === ver) return;
      notifiedVer = ver;
      showUpdateToast(res);
      const card = 构建更新卡片();
      card.dataset.rbAutoUpd = ver;
      渲染更新提示(card, res, true);
      if (typeof onNotify === "function") onNotify("Có bản mới " + ver, ver);
    } catch {}
  }
  setTimeout(tuDongKiemTraCapNhat, 3000);
  setInterval(tuDongKiemTraCapNhat, 120 * 1000);

  async function 显示更新完成提示() {
    const api = window.rbUpdater;
    if (!api || typeof api.consumeResult !== "function") return;
    try {
      const done = await api.consumeResult();
      if (!done || !done.version) return;
      const ver = String(done.version).replace(/[<>&"]/g, "");
      const oldVer = String(done.oldVersion || "").replace(/[<>&"]/g, "");
      const notes = Array.isArray(done.changelog) && done.changelog.length
        ? done.changelog
        : [
            "Giao diện Apple Liquid Glass đồng bộ toàn bộ cửa sổ & Hồ sơ 2 cột ngang",
            "Tối ưu hiệu năng Turbo giúp Zalo chạy mượt, tiết kiệm RAM & CPU",
            "Cập nhật tự động trực tiếp từ GitHub qua lệnh /capnhat trong Bot local"
          ];
      const avEl = document.querySelector(".rb-local-avatar");
      const avUrl = window.__rbAvatar || "";
      const avBg = (avEl && avEl.style.backgroundImage) || "";
      const orbInner = avUrl
        ? '<img src="' + avUrl + '" alt="ruaxbonz" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block">'
        : '<div class="rb-ob-orb-in" style="' + (avBg ? "background-image:" + avBg : "") + '"></div>';
      const ov = document.createElement("div");
      ov.id = "rb-onboard-overlay";
      const renderStep1 = () => {
        ov.innerHTML =
          '<div class="rb-ob-card">' +
            '<div class="rb-ob-orb">' + orbInner + '</div>' +
            '<div class="rb-ob-pill"><i></i>Đã kích hoạt thành công · ' + ver + '</div>' +
            '<div class="rb-ob-title">Welcome to ruaxbonz Zalo</div>' +
            '<div class="rb-ob-desc">Zalo PC của bạn vừa được cập nhật lên phiên bản <b>' + ver + '</b>' + (oldVer && oldVer !== ver ? ' (từ ' + oldVer + ')' : '') + '. Bấm tiếp tục để xem nhanh những thay đổi mới.</div>' +
            '<button type="button" class="rb-ob-btn" data-next>Tiếp tục →</button>' +
            '<div class="rb-ob-dots"><span class="on"></span><span></span></div>' +
          '</div>';
        const btn = ov.querySelector("[data-next]");
        if (btn) btn.onclick = renderStep2;
      };
      const renderStep2 = () => {
        const itemsHtml = notes.map((n, idx) =>
          '<div class="rb-ob-item"><span class="rb-ob-num">' + (idx + 1) + '</span><span>' + String(n).replace(/[<>&"]/g, "") + '</span></div>'
        ).join("");
        ov.innerHTML =
          '<div class="rb-ob-card">' +
            '<div class="rb-ob-pill"><i></i>Bản cập nhật ' + ver + '</div>' +
            '<div class="rb-ob-title">Có gì mới trong bản này?</div>' +
            '<div class="rb-ob-list">' + itemsHtml + '</div>' +
            '<button type="button" class="rb-ob-btn" data-done>Vào Zalo sử dụng</button>' +
            '<div class="rb-ob-dots"><span></span><span class="on"></span></div>' +
          '</div>';
        const btn = ov.querySelector("[data-done]");
        if (btn) {
          btn.onclick = () => {
            ov.classList.add("is-out");
            setTimeout(() => ov.remove(), 380);
          };
        }
      };
      renderStep1();
      document.body.appendChild(ov);

      const card = 构建更新卡片();
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">Cập nhật Zalo thành công</span><span class="rb-upd-badge" data-new="0"><i></i>Đã kích hoạt</span></div>' +
        '<div class="rb-upd-ask">Zalo đã khởi động lại và kích hoạt bản <b>' + ver + '</b> thành công.</div>' +
        '<div class="rb-upd-notes">' + notes.map((n) => "• " + String(n).replace(/[<>&"]/g, "")).join("<br>") + '</div>';
      addBack(card);
    } catch {}
  }
  setTimeout(显示更新完成提示, 1600);
  function 读取显卡信息() {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return "Không xác định";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "Không xác định") : "WebGL";
    } catch {
      return "Không xác định";
    }
  }

  async function 渲染系统信息卡片({ prefs, language }) {
    const card = 构建更新卡片();
    card.className = "rb-sys-card";
    card.innerHTML =
      '<div class="rb-upd-head"><span class="rb-upd-title">Thông tin máy & Zalo PC</span><span class="rb-upd-badge" data-new="1"><i></i>Đang đọc…</span></div>' +
      '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step">Đang lấy thông số phần cứng & Zalo…</span></div></div>';
    entries.scrollTop = entries.scrollHeight;

    const perf = window.__rbLocalPerformanceState?.() || { turbo: prefs.lowPower === true, mediaDefer: prefs.lowPower === true || prefs.dataSaver === true, tunedMedia: 0, parkedVideos: 0 };
    const gpu = 读取显卡信息();
    const screenInfo = `${screen.width}×${screen.height} (${window.devicePixelRatio || 1}x)`;
    const heap = performance.memory
      ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} / ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
      : "N/A";
    let sys = null;
    try {
      if (window.rbUpdater && typeof window.rbUpdater.getSysInfo === "function") {
        const res = await window.rbUpdater.getSysInfo();
        if (res && res.ok) sys = res;
      }
    } catch {}
    const esc = (v) => String(v ?? "N/A").replace(/[<>&"]/g, "");
    const osText = sys ? `${sys.os} [${sys.arch}]` : (navigator.userAgentData?.platform || navigator.platform || "Windows");
    const cpuText = sys ? `${sys.cpuModel} (${sys.cpuThreads} luồng)` : `${navigator.hardwareConcurrency || "?"} luồng`;
    const ramText = sys ? `${sys.ramUsedGb} / ${sys.ramTotalGb} GB (${sys.ramPct}%)` : (navigator.deviceMemory ? `~${navigator.deviceMemory} GB+` : "N/A");
    const ramPct = sys ? Math.max(4, Math.min(100, sys.ramPct || 0)) : 50;
    const verText = sys ? `ruaxbonz ${sys.version}` : "ruaxbonz Zalo PC v25.2.2";
    const engineText = sys ? `Electron ${sys.electron} · Chrome ${sys.chrome}` : "Electron / Chromium";
    const turboBadge = perf.turbo ? "Siêu mượt: Đang bật" : "Siêu mượt: Tắt";
    const netArr = sys && Array.isArray(sys.networks) ? sys.networks : [];
    const pub = sys && sys.pubNet ? sys.pubNet : null;
    const netLines = [];
    if (pub) {
      netLines.push(`<div>• <b>IP Public</b>: ${esc(pub.ip)}${sys.pingMs ? " (" + sys.pingMs + " ms)" : ""}</div>`);
      if (pub.isp) netLines.push(`<div>• <b>Nhà mạng</b>: ${esc(pub.isp)}</div>`);
      if (pub.city || pub.country) netLines.push(`<div>• <b>Vị trí</b>: ${esc([pub.city, pub.country].filter(Boolean).join(", "))}</div>`);
    }
    if (sys && sys.wifiSsid) netLines.push(`<div>• <b>Wi-Fi SSID</b>: ${esc(sys.wifiSsid)}</div>`);
    for (const n of netArr) {
      netLines.push(`<div>• <b>${esc(n.name)}</b>: ${esc(n.ip)}${n.mask ? " / " + esc(n.mask) : ""}${n.mac ? " (" + esc(n.mac) + ")" : ""}</div>`);
    }
    const netHtml = netLines.length ? netLines.join("") : `<div>${navigator.onLine ? "Đang kết nối mạng" : "Ngoại tuyến"}</div>`;
    const relArr = sys && Array.isArray(sys.releases) ? sys.releases : [];
    const relHtml = relArr.length
      ? '<div class="rb-upd-log" style="max-height:130px;margin-top:4px">' + relArr.map((r) => {
          const isCur = sys && sys.version && r.msg.includes(sys.version);
          const dt = r.date ? r.date.slice(0, 16).replace("T", " ") : "";
          return `<div><b>[${esc(r.sha)}]</b> ${esc(r.msg)}${isCur ? ' <span style="color:#30d158">● Đang dùng</span>' : ""}${dt ? ' <span style="opacity:.6">(' + esc(dt) + ')</span>' : ""}</div>`;
        }).join("") + '</div>'
      : "<div>Chưa tải được lịch sử từ GitHub</div>";
    const diskArr = sys && Array.isArray(sys.disks) ? sys.disks : [];
    const diskHtml = diskArr.length
      ? diskArr.map((d, idx) => {
          const dp = Math.max(2, Math.min(100, Number(d.pct) || 0));
          return '<div class="rb-disk-row"><div class="rb-disk-ico">' + macDiskSvg(dp, idx) + '</div><div class="rb-disk-meta"><div class="rb-disk-head"><b>' + esc(d.id) + (d.label ? ' ' + esc(d.label) : '') + '</b><span>' + esc(d.usedGb) + ' / ' + esc(d.totalGb) + ' GB (' + dp + '%)</span></div><div class="rb-sys-ram-track"><div class="rb-sys-ram-bar" style="width:' + dp + '%"></div></div></div></div>';
        }).join("")
      : "<div>Không đọc được danh sách ổ đĩa</div>";

    card.innerHTML =
      '<div class="rb-upd-head">' +
        '<span class="rb-upd-title">Thông tin máy & Zalo PC</span>' +
        '<span class="rb-upd-badge" data-new="' + (perf.turbo ? "0" : "1") + '"><i></i>' + turboBadge + '</span>' +
      '</div>' +
      '<div class="rb-sys-grid">' +
        '<div class="rb-sys-item full"><span>Hệ điều hành</span><strong>' + esc(osText) + '</strong></div>' +
        '<div class="rb-sys-item full"><span>Bộ xử lý (CPU)</span><strong>' + esc(cpuText) + '</strong></div>' +
        '<div class="rb-sys-item full"><span>Bộ nhớ RAM</span><strong>' + esc(ramText) + '</strong><div class="rb-sys-ram-track"><div class="rb-sys-ram-bar" style="width:' + ramPct + '%"></div></div></div>' +
        '<div class="rb-sys-item full"><span>Card đồ họa (GPU)</span><strong>' + esc(gpu) + '</strong></div>' +
        '<div class="rb-sys-item full"><span>Thông tin mạng (' + (navigator.onLine ? "Trực tuyến" : "Ngoại tuyến") + ')</span><div style="font-size:12px;line-height:1.55;color:#e2e8f0">' + netHtml + '</div></div>' +
        '<div class="rb-sys-item full"><span>Tất cả ổ đĩa (' + diskArr.length + ' ổ)</span>' + diskHtml + '</div>' +
        '<div class="rb-sys-item full"><span>Danh sách các bản đã cập nhật trên GitHub (' + relArr.length + ' bản)</span>' + relHtml + '</div>' +
        '<div class="rb-sys-item"><span>Phiên bản</span><strong>' + esc(verText) + '</strong></div>' +
        '<div class="rb-sys-item"><span>Màn hình</span><strong>' + esc(screenInfo) + '</strong></div>' +
        '<div class="rb-sys-item"><span>JS Heap Zalo</span><strong>' + esc(heap) + '</strong></div>' +
        '<div class="rb-sys-item"><span>Tiết kiệm mạng</span><strong>' + (perf.mediaDefer ? "Đang bật" : "Tắt") + '</strong></div>' +
        '<div class="rb-sys-item full"><span>Nhân chạy</span><strong>' + esc(engineText) + '</strong></div>' +
      '</div>';
    addBack(card);
    entries.scrollTop = entries.scrollHeight;
  }

  return { 检查在线更新, 执行在线更新, 渲染系统信息卡片, showPendingUpdate };
  };
  window.__rbSysInfo = function () { return ""; };
  window.__rbInitScanner = function ({ prefs, getSidebar, 播放提示音, getAudioCtx, setAudioCtx }) {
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
    if (getAudioCtx()?.state === "running") return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!getAudioCtx()) setAudioCtx(new Audio());
      getAudioCtx().resume().catch(() => {});
    } catch {}
  }
  document.addEventListener("pointerdown", 唤醒提示音, { capture: true, passive: true });
  document.addEventListener("keydown", 唤醒提示音, true);
  扫描新消息();
  new MutationObserver((changes) => {
    if (document.hidden || scanTimer) return;
    const hasSidebar = Boolean(getSidebar()?.isConnected);
    const relevant = changes.some((change) => {
      const target = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      if (!target) return false;
      if (hasSidebar && !getSidebar().contains(target)) return false;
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
  };
})();
