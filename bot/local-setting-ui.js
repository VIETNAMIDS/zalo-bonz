(() => {
  const CSS_ID = "rb-setting-ui-style";
  function injectStyle() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = `
      .rb-st-sec { margin-top: 10px; }
      .rb-st-sec:first-of-type { margin-top: 4px; }
      .rb-st-lbl { font-size: 12px; font-weight: 600; color: #f1f5f9; }
      .rb-st-sub { font-size: 11px; color: rgba(148,163,184,.84); margin: 2px 0 6px; }
      .rb-st-box { border-radius: 11px; background: rgba(8,12,20,.56); border: 1px solid rgba(255,255,255,.08); overflow: hidden; }
      .rb-st-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border-bottom: 1px solid rgba(255,255,255,.06); cursor: pointer; font-size: 12px; color: #e2e8f0; }
      .rb-st-row:last-child { border-bottom: 0; }
      .rb-st-row:hover { background: rgba(255,255,255,.04); }
      .rb-st-radio { width: 17px; height: 17px; border-radius: 50%; border: 1.5px solid rgba(148,163,184,.55); display: grid; place-items: center; flex-shrink: 0; transition: border-color .15s ease; }
      .rb-st-radio.on { border-color: #0a84ff; }
      .rb-st-radio.on::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #0a84ff; }
      .rb-st-sw { display: inline-block; position: relative; width: 38px !important; height: 22px !important; min-width: 38px !important; min-height: 22px !important; border-radius: 999px !important; background: rgba(148,163,184,.34); border: 1px solid rgba(255,255,255,.10); padding: 0; cursor: pointer; flex-shrink: 0; box-sizing: border-box; transition: background .16s ease, border-color .16s ease; }
      .rb-st-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,.45); transition: transform .16s ease; }
      .rb-st-sw.on { background: #0a84ff; border-color: rgba(56,189,248,.45); }
      .rb-st-sw.on::after { transform: translateX(16px); }
      .rb-st-sel { min-width: 118px; padding: 5px 10px; border-radius: 8px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.15); color: #f8fafc; font-size: 12px; cursor: pointer; outline: none; }
      .rb-st-sel option { background: #0f172a; color: #f8fafc; }
      .rb-st-foot-msg { margin-top: 8px; font-size: 11px; color: #86efac; min-height: 15px; }
    `;
    document.head.appendChild(st);
  }

  window.__rbInitSettingUi = function ({ addMessage, entries, onBack, onSyncLang, onNotify }) {
    let reqZalo = null;
    const ensureReq = () => {
      if (reqZalo) return reqZalo;
      const q = window.webpackJsonp;
      if (q && q.push !== Array.prototype.push) {
        const id = "ruaxbonz/local-setting-bridge";
        try { q.push([[], { [id]: (_m, _e, r) => { reqZalo = r; } }, [[id]]]); } catch {}
      }
      return reqZalo;
    };
    const mod = (id) => {
      const r = ensureReq();
      if (!r || !r.m || !r.m[id]) return null;
      try { return r(id); } catch { return null; }
    };

    async function renderSettingAccount() {
      injectStyle();
      const b = addMessage("");
      const card = document.createElement("div");
      card.className = "rb-cln-card";
      b.replaceChildren(card);

      const stInst = (() => { try { return mod("igA5")?.default?.getInstance?.() || null; } catch { return null; } })();
      const uid = (stInst && stInst.userScopedPrefix) || "";
      const cfg = mod("Enw1")?.g || null;
      const langMod = mod("c51z")?.a || null;
      const idxMod = mod("1pet") || null;

      let showAll = cfg ? !!cfg.getConfigShowAllUser(uid) : true;
      let autoLaunch = cfg ? !!cfg.getLaunch() : false;
      let rememberMe = cfg ? !!cfg.isRememberMe() : true;
      const showRemember = cfg && typeof cfg.isShowSettingRemember === "function" ? !!cfg.isShowSettingRemember() : true;
      const curIdx = langMod?.currentLanguage?.();
      let curLang = (langMod?.getCurrentLanguageName?.() === "en" || (idxMod && curIdx === idxMod.LANG_INDEX_EN)) ? "en" : "vi";

      const avImg = document.querySelector(".nav__tabs__zalo img, .zavatar img")?.src || "";
      const liveReady = Boolean(cfg && langMod);

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
            (avImg ? '<img src="' + avImg + '" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.22)">' : '') +
            '<span class="rb-upd-title">Cài đặt tài khoản &amp; Chung</span>' +
          '</div>' +
          '<span class="rb-upd-badge" data-new="' + (liveReady ? "0" : "1") + '"><i></i>' + (uid ? ("ID " + uid.slice(0, 10)) : (liveReady ? "Đồng bộ real" : "Chưa sẵn sàng")) + '</span>' +
        '</div>' +
        '<div class="rb-st-sec">' +
          '<div class="rb-st-lbl">Danh bạ</div>' +
          '<div class="rb-st-sub">Danh sách bạn bè được hiển thị trong danh bạ</div>' +
          '<div class="rb-st-box">' +
            '<div class="rb-st-row" data-act="all"><span>Hiển thị tất cả bạn bè</span><span class="rb-st-radio' + (showAll ? " on" : "") + '"></span></div>' +
            '<div class="rb-st-row" data-act="active"><span>Chỉ hiển thị bạn bè đang sử dụng ruaxbonz</span><span class="rb-st-radio' + (!showAll ? " on" : "") + '"></span></div>' +
          '</div>' +
        '</div>' +
        '<div class="rb-st-sec">' +
          '<div class="rb-st-lbl">Ngôn ngữ</div>' +
          '<div class="rb-st-box" style="margin-top:6px">' +
            '<div class="rb-st-row" style="cursor:default"><span>Thay đổi ngôn ngữ</span>' +
              '<select class="rb-st-sel" data-lang>' +
                '<option value="vi"' + (curLang === "vi" ? " selected" : "") + '>Tiếng Việt</option>' +
                '<option value="en"' + (curLang === "en" ? " selected" : "") + '>English</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rb-st-sec">' +
          '<div class="rb-st-lbl">Khởi động &amp; ghi nhớ tài khoản</div>' +
          '<div class="rb-st-box" style="margin-top:6px">' +
            '<div class="rb-st-row" data-act="launch"><span>Khởi động ruaxbonz khi mở máy</span><span class="rb-st-sw' + (autoLaunch ? " on" : "") + '" role="switch" aria-checked="' + autoLaunch + '"></span></div>' +
            (showRemember ? '<div class="rb-st-row" data-act="remember"><span>Ghi nhớ tài khoản đăng nhập</span><span class="rb-st-sw' + (rememberMe ? " on" : "") + '" role="switch" aria-checked="' + rememberMe + '"></span></div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="rb-st-foot-msg" data-stmsg></div>';

      const msgEl = card.querySelector("[data-stmsg]");
      const flash = (txt, err) => {
        if (!msgEl) return;
        msgEl.style.color = err ? "#fca5a5" : "#86efac";
        msgEl.textContent = txt;
      };

      const paintContact = () => {
        card.querySelector('[data-act="all"] .rb-st-radio')?.classList.toggle("on", showAll);
        card.querySelector('[data-act="active"] .rb-st-radio')?.classList.toggle("on", !showAll);
      };
      const setContactMode = (next) => {
        if (next === showAll) return;
        if (!cfg) return flash("Chưa kết nối được cấu hình Zalo. Mở cửa sổ chính xong thử lại.", true);
        showAll = next;
        paintContact();
        cfg.setConfigShowAllUser(uid, next ? 1 : 0);
        try { mod("Ydol")?.default?.send(mod("97kL")?.FriendListActions?.CHANGE_MODE_SHOW_CONTACT, null); } catch {}
        try { mod("Yi2m")?.default?.logAction?.(next ? 248010101 : 248010102); } catch {}
        flash(next ? "Đã chuyển sang hiển thị tất cả bạn bè." : "Đã chuyển sang chỉ hiển thị bạn bè dùng ruaxbonz.");
        if (typeof onNotify === "function") onNotify("Đã cập nhật Danh bạ");
      };
      card.querySelector('[data-act="all"]')?.addEventListener("click", () => setContactMode(true));
      card.querySelector('[data-act="active"]')?.addEventListener("click", () => setContactMode(false));

      const langSel = card.querySelector("[data-lang]");
      if (langSel) {
        langSel.onchange = () => {
          const next = langSel.value === "en" ? "en" : "vi";
          const targetIdx = next === "en" ? idxMod?.LANG_INDEX_EN : idxMod?.LANG_INDEX_VI;
          if (!langMod || targetIdx === undefined) return flash("Chưa đổi được ngôn ngữ ngay lúc này.", true);
          const applyUi = () => {
            try { langMod.changeToLang(targetIdx, false, []); } catch {}
            try { window.$zapp?.changeLanguage?.(targetIdx); } catch {}
            try { mod("Yi2m")?.default?.logAction?.(next === "vi" ? 248010201 : 248010202); } catch {}
            if (typeof onSyncLang === "function") onSyncLang(next);
            flash(next === "en" ? "Đã đổi ngôn ngữ sang English." : "Đã đổi ngôn ngữ sang Tiếng Việt.");
          };
          const apiD = mod("dThN")?.default;
          if (uid && apiD?.updateLanguage) apiD.updateLanguage(targetIdx).then(applyUi).catch(applyUi);
          else applyUi();
        };
      }

      const launchRow = card.querySelector('[data-act="launch"]');
      const launchSw = launchRow?.querySelector(".rb-st-sw");
      if (window.$zconfig && typeof window.$zconfig.checkAutoLaunchEnable === "function") {
        window.$zconfig.checkAutoLaunchEnable().then((en) => {
          autoLaunch = !!en;
          if (cfg) cfg.setLaunch(autoLaunch);
          if (launchSw) { launchSw.classList.toggle("on", autoLaunch); launchSw.setAttribute("aria-checked", String(autoLaunch)); }
        }).catch(() => {});
      }
      launchRow?.addEventListener("click", () => {
        autoLaunch = !autoLaunch;
        if (launchSw) { launchSw.classList.toggle("on", autoLaunch); launchSw.setAttribute("aria-checked", String(autoLaunch)); }
        try { window.$zconfig?.toggleAutoLaunch?.(autoLaunch); } catch {}
        try { cfg?.setLaunch?.(autoLaunch); } catch {}
        try { mod("Yi2m")?.default?.logAction?.(autoLaunch ? 248010301 : 248010302); } catch {}
        flash(autoLaunch ? "Đã bật khởi động ruaxbonz cùng Windows." : "Đã tắt khởi động ruaxbonz cùng Windows.");
      });

      const remRow = card.querySelector('[data-act="remember"]');
      const remSw = remRow?.querySelector(".rb-st-sw");
      remRow?.addEventListener("click", () => {
        if (!cfg) return flash("Chưa kết nối được cấu hình tài khoản.", true);
        rememberMe = !rememberMe;
        if (remSw) { remSw.classList.toggle("on", rememberMe); remSw.setAttribute("aria-checked", String(rememberMe)); }
        try { cfg.setRememberMe(rememberMe); } catch {}
        try { mod("Yi2m")?.default?.logAction?.(rememberMe ? 248010303 : 248010304); } catch {}
        flash(rememberMe ? "Đã bật ghi nhớ tài khoản đăng nhập." : "Đã tắt ghi nhớ tài khoản đăng nhập.");
      });

      if (typeof onBack === "function") {
        const w = document.createElement("div"); w.className = "rb-back-row";
        const btn = document.createElement("button"); btn.type = "button"; btn.className = "rb-back-btn";
        btn.textContent = "← Quay trở về";
        btn.onclick = () => onBack();
        w.appendChild(btn); card.appendChild(w);
      }
      entries.scrollTop = entries.scrollHeight;
    }

    return { renderSettingAccount };
  };
})();
