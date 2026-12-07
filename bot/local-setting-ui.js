(() => {
  const CSS_ID = "rb-setting-ui-style";
  function injectStyle() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = `
      .rb-st-tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3px; padding: 3px; border-radius: 10px; background: rgba(8,12,20,.65); border: 1px solid rgba(255,255,255,.08); margin: 4px 0 10px; }
      .rb-st-tab { padding: 6px 4px !important; min-height: 28px !important; border-radius: 7px !important; border: 0 !important; background: transparent !important; color: rgba(148,163,184,.9) !important; font-size: 11px !important; font-weight: 600; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: background .15s ease, color .15s ease; }
      .rb-st-chk { width: 15px; height: 15px; border-radius: 4px; border: 1.5px solid rgba(148,163,184,.55); display: inline-grid; place-items: center; flex-shrink: 0; }
      .rb-st-chk.on { background: #0a84ff; border-color: #0a84ff; }
      .rb-st-chk.on::after { content: "✓"; color: #fff; font-size: 10.5px; font-weight: 800; line-height: 1; }
      .rb-st-dbar { display: flex; height: 8px; border-radius: 999px; background: rgba(148,163,184,.24); overflow: hidden; }
      .rb-st-dbar i { display: block; height: 100%; }
      .rb-st-pcards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin-top: 8px; }
      .rb-st-pcard { display: flex !important; flex-direction: column; align-items: center; gap: 7px; width: 100% !important; min-height: 0 !important; padding: 9px 9px 8px !important; border-radius: 14px !important; background: rgba(15,23,42,.58) !important; border: 1.5px solid rgba(255,255,255,.12) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.10); color: #cbd5e1 !important; font-size: 11.5px !important; font-weight: 600; cursor: pointer; transition: border-color .16s ease, background .16s ease, transform .14s ease; }
      .rb-st-pcard:hover { background: rgba(255,255,255,.08) !important; border-color: rgba(125,211,252,.35) !important; }
      .rb-st-pcard.on { border-color: #38bdf8 !important; background: linear-gradient(155deg, rgba(14,165,233,.20), rgba(59,130,246,.12)) !important; color: #f8fafc !important; box-shadow: 0 0 16px rgba(56,189,248,.22), inset 0 1px 0 rgba(255,255,255,.18); }
      .rb-st-mwin { width: 100%; height: 48px; border-radius: 9px !important; padding: 7px 8px; box-sizing: border-box; display: flex; gap: 6px; align-items: center; border: 1px solid rgba(255,255,255,.14); overflow: hidden; }
      .rb-st-mwin.is-light { background: linear-gradient(135deg,#e0f2fe,#f8fafc); }
      .rb-st-mwin.is-dark { background: linear-gradient(135deg,#0f172a,#1e293b); }
      .rb-st-mwin.is-sys { background: linear-gradient(90deg,#f8fafc 50%,#0f172a 50%); }
      .rb-st-mwin span { width: 10px; height: 10px; border-radius: 50%; background: #38bdf8; flex-shrink: 0; }
      .rb-st-mwin div { flex: 1; display: grid; gap: 3px; }
      .rb-st-mwin b, .rb-st-mwin i { display: block; height: 5px; border-radius: 3px; background: rgba(148,163,184,.45); }
      .rb-st-mwin i { width: 65%; background: #38bdf8; margin-left: auto; }
      .rb-st-kchip { padding: 4px 10px; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); color: #94a3b8; }
      .rb-st-kchip.on { background: rgba(14,165,233,.24); border-color: #38bdf8; color: #f8fafc; }
      .rb-st-tab.on { background: rgba(10,132,255,.22) !important; color: #f8fafc !important; box-shadow: inset 0 0 0 1px rgba(56,189,248,.35); }
      .rb-st-sec { margin-top: 10px; }
      .rb-st-sec:first-of-type { margin-top: 2px; }
      .rb-st-lbl { font-size: 12px; font-weight: 600; color: #f1f5f9; }
      .rb-st-sub { font-size: 11px; color: rgba(148,163,184,.84); margin: 2px 0 6px; line-height: 1.4; }
      .rb-st-box { border-radius: 11px; background: rgba(8,12,20,.56); border: 1px solid rgba(255,255,255,.08); overflow: hidden; margin-top: 5px; }
      .rb-st-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px; border-bottom: 1px solid rgba(255,255,255,.06); cursor: pointer; font-size: 12px; color: #e2e8f0; }
      .rb-st-row:last-child { border-bottom: 0; }
      .rb-st-row:hover { background: rgba(255,255,255,.04); }
      .rb-st-radio { width: 17px; height: 17px; border-radius: 50%; border: 1.5px solid rgba(148,163,184,.55); display: grid; place-items: center; flex-shrink: 0; }
      .rb-st-radio.on { border-color: #0a84ff; }
      .rb-st-radio.on::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #0a84ff; }
      .rb-st-sw { display: inline-block; position: relative; width: 38px !important; height: 22px !important; min-width: 38px !important; min-height: 22px !important; border-radius: 999px !important; background: rgba(148,163,184,.34); border: 1px solid rgba(255,255,255,.10); padding: 0; cursor: pointer; flex-shrink: 0; box-sizing: border-box; transition: background .16s ease, border-color .16s ease; }
      .rb-st-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,.45); transition: transform .16s ease; }
      .rb-st-sw.on { background: #0a84ff; border-color: rgba(56,189,248,.45); }
      .rb-st-sw.on::after { transform: translateX(16px); }
      .rb-st-sel { min-width: 118px; padding: 5px 10px; border-radius: 8px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.15); color: #f8fafc; font-size: 12px; cursor: pointer; outline: none; }
      .rb-st-sel option { background: #0f172a; color: #f8fafc; }
      .rb-st-val { font-size: 11.5px; color: rgba(148,163,184,.9); display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .rb-st-form { display: grid; gap: 7px; padding: 10px 12px; background: rgba(255,255,255,.03); border-top: 1px solid rgba(255,255,255,.06); }
      .rb-st-inp { width: 100%; box-sizing: border-box; padding: 7px 10px !important; min-height: 32px !important; border-radius: 8px !important; background: rgba(8,12,20,.72) !important; border: 1px solid rgba(255,255,255,.14) !important; color: #f8fafc !important; font-size: 12px !important; outline: none; }
      .rb-st-fbtns { display: flex; gap: 7px; }
      .rb-st-fbtns button { flex: 1; min-height: 30px !important; border-radius: 8px !important; font-size: 11.5px !important; font-weight: 600; cursor: pointer; }
      .rb-st-btn-ok { border: 0 !important; background: #0a84ff !important; color: #fff !important; }
      .rb-st-btn-no { border: 1px solid rgba(255,255,255,.14) !important; background: rgba(255,255,255,.06) !important; color: #e2e8f0 !important; }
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
    const loadSecurityChunk = async () => {
      const r = ensureReq();
      if (r && typeof r.e === "function" && (!r.m || !r.m["fi7C"])) {
        try { await r.e(9); } catch {}
      }
    };
    const mod = (id) => {
      const r = ensureReq();
      if (!r || !r.m || !r.m[id]) return null;
      try { return r(id); } catch { return null; }
    };
    const asciiCode = (s) => s.split("").map((c) => c.charCodeAt(0)).reduce((a, b) => a + "" + b);
    let _healedRemme = false;
    const healRememberSession = (tries = 0) => {
      if (_healedRemme || tries > 14) return;
      const cfg = mod("Enw1")?.g || null;
      if (!cfg) { setTimeout(() => healRememberSession(tries + 1), 800); return; }
      _healedRemme = true;
      try {
        if (localStorage.getItem("rb_remme_pref") === "0") return;
        if (typeof cfg.isRememberMe === "function" && !cfg.isRememberMe()) {
          cfg.setRememberMe(true);
        } else if (typeof cfg.flushCookiePrivate === "function") {
          cfg.flushCookiePrivate("_remme_", "y");
        }
      } catch {}
    };
    setTimeout(() => healRememberSession(0), 600);

    async function renderSettingAccount() {
      injectStyle();
      const b = addMessage("");
      const card = document.createElement("div");
      card.className = "rb-cln-card";
      b.replaceChildren(card);
      await loadSecurityChunk();

      const stInst = (() => { try { return mod("igA5")?.default?.getInstance?.() || null; } catch { return null; } })();
      const store = (() => { try { return mod("emRR")?.default || null; } catch { return null; } })();
      const stState = (() => { try { return store?.getState?.() || null; } catch { return null; } })();
      const uid = String(stState?.user?.userId || mod("PoHQ")?.p?.getSessionUserId?.() || stInst?.userScopedPrefix || "");
      const cfg = mod("Enw1")?.g || null;
      const langMod = mod("c51z")?.a || null;
      const idxMod = mod("1pet") || null;
      const actMod = mod("97kL") || null;
      const busMod = mod("Ydol")?.default || null;
      const tfaMod = mod("fi7C") || null;
      const authMod = mod("X4fA")?.default || null;
      const apiD = mod("dThN")?.default || null;
      const poHq = mod("PoHQ")?.p || null;
      const errMod = mod("ptcT")?.a || null;
      const errCodeMod = mod("kEG/")?.a || null;
      const privacyMod = mod("WAHU")?.default || null;
      const modalMgr = mod("h0sc")?.ModalManagerV2 || null;
      const cryptMod = mod("GbHB")?.a || null;

      let activeTab = "general";
      let openForm = "";
      let showAll = cfg ? !!cfg.getConfigShowAllUser(uid) : true;
      let autoLaunch = cfg ? !!cfg.getLaunch() : false;
      let rememberMe = cfg ? !!cfg.isRememberMe() : true;
      const showRemember = cfg && typeof cfg.isShowSettingRemember === "function" ? !!cfg.isShowSettingRemember() : true;
      const curIdx = langMod?.currentLanguage?.();
      let curLang = (langMod?.getCurrentLanguageName?.() === "en" || (idxMod && curIdx === idxMod.LANG_INDEX_EN)) ? "en" : "vi";
      let hasPassLock = Boolean(stState?.status?.isSetPassCode ?? (cfg && cfg.isSetPassCode ? cfg.isSetPassCode() : cfg?.getPassCode?.()?.passCode));
      let hasPw = Boolean(poHq && typeof poHq.hasPw === "function" ? (poHq.hasPw() !== false) : true);
      if (poHq && typeof poHq.hasPw === "function" && poHq.hasPw() === undefined && apiD?.checkHasPassword) {
        apiD.checkHasPassword().then((r) => {
          hasPw = r && 1 === r.has_password;
          try { poHq.checkHasPw(hasPw); } catch {}
          if (card.isConnected && activeTab === "security") draw();
        }).catch(() => {});
      }
      const tfaCtrl = (() => { try { return tfaMod && typeof tfaMod.default === "function" ? tfaMod.default() : null; } catch { return null; } })();
      if (privacyMod && typeof privacyMod.fetchSetting === "function") try { privacyMod.fetchSetting(); } catch {}
      let tfaOn = Boolean(tfaCtrl && tfaMod && tfaCtrl.getStatus() === tfaMod.TFAStatus?.ON);
      const showTfa = Boolean(tfaMod && (!tfaMod.isTFAEnabled || tfaMod.isTFAEnabled()));
      let tfaOtpState = null;
      let tfaCdTimer = null;
      if (tfaCtrl && typeof tfaCtrl.addEventListener === "function") {
        tfaCtrl.addEventListener("onchange", (ev) => {
          tfaOn = Boolean(ev && ev.status === tfaMod?.TFAStatus?.ON);
          if (card.isConnected && activeTab === "security") draw();
        });
      }
      const avImg = stState?.user?.avatar || document.querySelector(".nav__tabs__zalo img, .zavatar img")?.src || "";
      const chev = '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';

      const draw = (statusTxt, isErr) => {
        const generalHtml =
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
            '<div class="rb-st-box">' +
              '<div class="rb-st-row" style="cursor:default"><span>Thay đổi ngôn ngữ</span>' +
                '<select class="rb-st-sel" data-lang><option value="vi"' + (curLang === "vi" ? " selected" : "") + '>Tiếng Việt</option><option value="en"' + (curLang === "en" ? " selected" : "") + '>English</option></select>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rb-st-sec">' +
            '<div class="rb-st-lbl">Khởi động &amp; ghi nhớ tài khoản</div>' +
            '<div class="rb-st-box">' +
              '<div class="rb-st-row" data-act="launch"><span>Khởi động ruaxbonz khi mở máy</span><span class="rb-st-sw' + (autoLaunch ? " on" : "") + '" role="switch" aria-checked="' + autoLaunch + '"></span></div>' +
              (showRemember ? '<div class="rb-st-row" data-act="remember"><span>Ghi nhớ tài khoản đăng nhập</span><span class="rb-st-sw' + (rememberMe ? " on" : "") + '" role="switch" aria-checked="' + rememberMe + '"></span></div>' : '') +
            '</div>' +
          '</div>';

        const pwFormHtml = openForm === "pw" ? (
          '<div class="rb-st-form">' +
            (hasPw ? '<input class="rb-st-inp" type="password" data-pw-old placeholder="Mật khẩu hiện tại">' : '') +
            '<input class="rb-st-inp" type="password" data-pw-new placeholder="Mật khẩu mới">' +
            '<input class="rb-st-inp" type="password" data-pw-re placeholder="Nhập lại mật khẩu mới">' +
            '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-pw-save>' + (hasPw ? "Cập nhật mật khẩu" : "Tạo mật khẩu") + '</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
          '</div>'
        ) : "";

        const lockFormHtml = openForm === "lock" ? (
          hasPassLock ? (
            '<div class="rb-st-form">' +
              '<input class="rb-st-inp" type="password" data-lk-cur placeholder="Nhập mã khóa hiện tại để tắt">' +
              '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-lk-lock-now>Khóa ngay (Ctrl+L)</button><button type="button" class="rb-st-btn-no" data-lk-off>Tắt mã khóa</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
            '</div>'
          ) : (
            '<div class="rb-st-form">' +
              '<input class="rb-st-inp" type="password" data-lk-new placeholder="Nhập mã khóa mới (tối thiểu 4 ký tự)">' +
              '<input class="rb-st-inp" type="password" data-lk-re placeholder="Xác nhận mã khóa mới">' +
              '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-lk-on>Bật khóa màn hình</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
            '</div>'
          )
        ) : "";

        const tfaOtpHtml = tfaOtpState ? (
          '<div class="rb-st-form">' +
            '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.45">' + tfaOtpState.desc + '</div>' +
            (tfaOtpState.needInput ? '<input class="rb-st-inp" type="text" inputmode="numeric" maxlength="10" data-tfa-otp placeholder="Nhập mã xác thực OTP">' : '') +
            '<div class="rb-st-fbtns">' +
              (tfaOtpState.needInput
                ? '<button type="button" class="rb-st-btn-ok" data-tfa-submit>Xác nhận OTP</button><button type="button" class="rb-st-btn-no" data-tfa-resend' + (tfaOtpState.cd > 0 ? ' disabled style="opacity:.5"' : '') + '>' + (tfaOtpState.cd > 0 ? ('Gửi lại (' + tfaOtpState.cd + 's)') : 'Gửi lại OTP') + '</button>'
                : '<button type="button" class="rb-st-btn-ok" data-tfa-send>Gửi mã OTP</button>') +
              '<button type="button" class="rb-st-btn-no" data-tfa-cancel>Hủy</button>' +
            '</div>' +
          '</div>'
        ) : "";

        const securityHtml =
          '<div class="rb-st-sec">' +
            '<div class="rb-st-lbl">Mật khẩu đăng nhập</div>' +
            '<div class="rb-st-box">' +
              '<div class="rb-st-row" data-act="pw"><span>' + (hasPw ? "Đổi mật khẩu" : "Tạo mật khẩu đăng nhập") + '</span><span class="rb-st-val">' + chev + '</span></div>' +
              pwFormHtml +
            '</div>' +
          '</div>' +
          '<div class="rb-st-sec">' +
            '<div class="rb-st-lbl">Khóa màn hình ruaxbonz</div>' +
            '<div class="rb-st-sub">Khóa màn hình ruaxbonz của bạn bằng Ctrl + L, khi bạn không sử dụng máy tính.</div>' +
            '<div class="rb-st-box">' +
              '<div class="rb-st-row" data-act="lock"><span>Khóa màn hình ruaxbonz</span><span class="rb-st-val">' + (hasPassLock ? "Đang bật" : "Đã tắt") + chev + '</span></div>' +
              lockFormHtml +
            '</div>' +
          '</div>' +
          (showTfa ? (
            '<div class="rb-st-sec">' +
              '<div class="rb-st-lbl">Bảo mật 2 lớp</div>' +
              '<div class="rb-st-box">' +
                '<div class="rb-st-row" data-act="tfa"><span style="line-height:1.45">Sau khi bật, bạn sẽ được yêu cầu nhập mã OTP hoặc xác thực từ thiết bị di động sau khi đăng nhập trên thiết bị lạ.</span><span class="rb-st-sw' + (tfaOn ? " on" : "") + '" role="switch" aria-checked="' + tfaOn + '"></span></div>' +
                tfaOtpHtml +
              '</div>' +
            '</div>'
          ) : "");

        const flash = (txt, err) => {
          const m = card.querySelector("[data-stmsg]");
          if (!m) return;
          m.style.color = err ? "#fca5a5" : "#86efac";
          m.textContent = txt;
        };
        const extraTab = !["general", "security"].includes(activeTab) && window.__rbRenderSettingExtraTab
          ? window.__rbRenderSettingExtraTab({ tab: activeTab, mod, uid, stState, flash, draw, modalMgr, idxMod })
          : null;

        card.innerHTML =
          '<div class="rb-upd-head">' +
            '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
              (avImg ? '<img src="' + avImg + '" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.22)">' : '') +
              '<span class="rb-upd-title">Cài đặt tài khoản</span>' +
            '</div>' +
            '<span class="rb-upd-badge" data-new="' + (cfg ? "0" : "1") + '"><i></i>' + (uid ? ("ID " + uid.slice(0, 10)) : (cfg ? "Đồng bộ real" : "Chưa sẵn sàng")) + '</span>' +
          '</div>' +
          '<div class="rb-st-tabs">' +
            '<button type="button" class="rb-st-tab' + (activeTab === "general" ? " on" : "") + '" data-tab="general">1. Chung</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "security" ? " on" : "") + '" data-tab="security">2. Bảo mật</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "privacy" ? " on" : "") + '" data-tab="privacy">3. Riêng tư</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "sync" ? " on" : "") + '" data-tab="sync">4. Đồng bộ</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "data" ? " on" : "") + '" data-tab="data">5. Dữ liệu</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "appearance" ? " on" : "") + '" data-tab="appearance">6. Giao diện</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "notifications" ? " on" : "") + '" data-tab="notifications">7. Thông báo</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "messages" ? " on" : "") + '" data-tab="messages">8. Tin nhắn</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "calls" ? " on" : "") + '" data-tab="calls">9. Cuộc gọi</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "utilities" ? " on" : "") + '" data-tab="utilities">10. Tiện ích</button>' +
          '</div>' +
          (activeTab === "general" ? generalHtml : activeTab === "security" ? securityHtml : (extraTab ? extraTab.html : "")) +
          '<div class="rb-st-foot-msg" data-stmsg></div>';

        if (statusTxt) flash(statusTxt, isErr);
        if (extraTab && typeof extraTab.bind === "function") extraTab.bind(card);

        card.querySelectorAll("[data-tab]").forEach((btn) => {
          btn.onclick = () => { activeTab = btn.dataset.tab; openForm = ""; draw(); };
        });

        card.querySelector('[data-act="all"]')?.addEventListener("click", () => {
          if (!cfg) return flash("Chưa kết nối được cấu hình Zalo.", true);
          if (showAll) return;
          showAll = true; cfg.setConfigShowAllUser(uid, 1);
          try { mod("Ydol")?.default?.send(mod("97kL")?.FriendListActions?.CHANGE_MODE_SHOW_CONTACT, null); } catch {}
          if (typeof onNotify === "function") onNotify("Đã cập nhật Danh bạ");
          draw("Đã chuyển sang hiển thị tất cả bạn bè.");
        });
        card.querySelector('[data-act="active"]')?.addEventListener("click", () => {
          if (!cfg) return flash("Chưa kết nối được cấu hình Zalo.", true);
          if (!showAll) return;
          showAll = false; cfg.setConfigShowAllUser(uid, 0);
          try { mod("Ydol")?.default?.send(mod("97kL")?.FriendListActions?.CHANGE_MODE_SHOW_CONTACT, null); } catch {}
          if (typeof onNotify === "function") onNotify("Đã cập nhật Danh bạ");
          draw("Đã chuyển sang chỉ hiển thị bạn bè dùng ruaxbonz.");
        });

        const langSel = card.querySelector("[data-lang]");
        if (langSel) {
          langSel.onchange = () => {
            const next = langSel.value === "en" ? "en" : "vi";
            const targetIdx = next === "en" ? idxMod?.LANG_INDEX_EN : idxMod?.LANG_INDEX_VI;
            if (!langMod || targetIdx === undefined) return flash("Chưa đổi được ngôn ngữ ngay lúc này.", true);
            const applyUi = () => {
              curLang = next;
              try { langMod.changeToLang(targetIdx, false, []); } catch {}
              try { window.$zapp?.changeLanguage?.(targetIdx); } catch {}
              if (typeof onSyncLang === "function") onSyncLang(next);
              draw(next === "en" ? "Đã đổi ngôn ngữ sang English." : "Đã đổi ngôn ngữ sang Tiếng Việt.");
            };
            const apiD = mod("dThN")?.default;
            if (uid && apiD?.updateLanguage) apiD.updateLanguage(targetIdx).then(applyUi).catch(applyUi);
            else applyUi();
          };
        }

        card.querySelector('[data-act="launch"]')?.addEventListener("click", () => {
          autoLaunch = !autoLaunch;
          try { window.$zconfig?.toggleAutoLaunch?.(autoLaunch); } catch {}
          try { cfg?.setLaunch?.(autoLaunch); } catch {}
          draw(autoLaunch ? "Đã bật khởi động ruaxbonz cùng Windows." : "Đã tắt khởi động ruaxbonz cùng Windows.");
        });
        card.querySelector('[data-act="remember"]')?.addEventListener("click", () => {
          if (!cfg) return flash("Chưa kết nối được cấu hình tài khoản.", true);
          rememberMe = !rememberMe;
          try { localStorage.setItem("rb_remme_pref", rememberMe ? "1" : "0"); } catch {}
          try { cfg.setRememberMe(rememberMe); } catch {}
          draw(rememberMe ? "Đã bật ghi nhớ tài khoản đăng nhập." : "Đã tắt ghi nhớ tài khoản đăng nhập.");
        });

        card.querySelector('[data-act="pw"]')?.addEventListener("click", () => {
          openForm = openForm === "pw" ? "" : "pw";
          draw();
        });
        card.querySelector('[data-act="lock"]')?.addEventListener("click", () => {
          openForm = openForm === "lock" ? "" : "lock";
          draw();
        });
        card.querySelector('[data-form-close]')?.addEventListener("click", () => { openForm = ""; draw(); });

        card.querySelector('[data-pw-save]')?.addEventListener("click", async () => {
          const oldPw = hasPw ? (card.querySelector('[data-pw-old]')?.value || "") : "";
          const newPw = card.querySelector('[data-pw-new]')?.value || "";
          const rePw = card.querySelector('[data-pw-re]')?.value || "";
          if (hasPw && !oldPw) return flash("Vui lòng nhập mật khẩu hiện tại.", true);
          if (!newPw || newPw !== rePw) return flash("Mật khẩu mới và nhập lại không khớp.", true);
          if (!authMod || !authMod.updatePassword) return flash("Chưa tải được mô-đun đổi mật khẩu.", true);
          try {
            await authMod.updatePassword(authMod.getZaloClientID(), oldPw, newPw, rePw);
            hasPw = true; try { poHq?.checkHasPw?.(true); } catch {}
            openForm = "";
            draw("Đổi mật khẩu thành công.");
          } catch (err) {
            const p = errMod ? errMod(err) : null;
            let msg = p?.errorMessageLocalize || "";
            if (!msg && errCodeMod && p?.errorCode === errCodeMod.INVALID_PHONE_NUMBER_OR_PASSWORD) msg = "Mật khẩu hiện tại không đúng.";
            flash(msg || ("Lỗi đổi mật khẩu" + (p?.errorCode ? (" (mã " + p.errorCode + ")") : " — kiểm tra lại mật khẩu.")), true);
          }
        });

        const notifyPassLockChanged = () => {
          const act = actMod?.GeneralActions?.SET_PASS_CODE_STATUS_CHANGED;
          if (!act) return;
          try { store?.dispatch?.({ type: act }); } catch {}
          try { busMod?.send?.(act, null); } catch {}
        };

        card.querySelector('[data-lk-on]')?.addEventListener("click", () => {
          const c1 = card.querySelector('[data-lk-new]')?.value || "";
          const c2 = card.querySelector('[data-lk-re]')?.value || "";
          if (c1.length < 4) return flash("Mã khóa tối thiểu 4 ký tự.", true);
          if (c1 !== c2) return flash("Hai mã khóa không khớp.", true);
          if (!cfg || !cryptMod || !uid) return flash("Chưa kết nối được bộ mã hóa khóa Zalo.", true);
          try {
            cfg.setPassCode(cryptMod.encrypt(asciiCode(c1), uid, true), true);
            notifyPassLockChanged();
            hasPassLock = true; openForm = "";
            draw("Đã bật khóa màn hình ruaxbonz (nhấn Ctrl + L để khóa).");
          } catch { flash("Không lưu được mã khóa.", true); }
        });

        card.querySelector('[data-lk-lock-now]')?.addEventListener("click", () => {
          const act = actMod?.GeneralActions?.APP_LOCK_STATUS_CHANGED;
          if (!store || !act) return flash("Chưa kết nối được Redux khóa màn hình.", true);
          store.dispatch({ type: act, payload: { isAppLock: true } });
        });

        card.querySelector('[data-lk-off]')?.addEventListener("click", () => {
          const cur = card.querySelector('[data-lk-cur]')?.value || "";
          if (!cfg || !cryptMod || !uid) return flash("Chưa kết nối được bộ mã hóa khóa Zalo.", true);
          const stored = cfg.getPassCode()?.passCode;
          const asc = asciiCode(cur);
          const match = cryptMod.encrypt(asc, uid, true) == stored || cryptMod.encryptcl(asc) == stored;
          if (!match) return flash("Mã khóa hiện tại không đúng.", true);
          cfg.setPassCode(cryptMod.encrypt(asc, uid, true), false);
          notifyPassLockChanged();
          hasPassLock = false; openForm = "";
          draw("Đã tắt khóa màn hình ruaxbonz.");
        });

        const stripHtml = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        const startTfaCd = (sec) => {
          if (tfaCdTimer) { clearInterval(tfaCdTimer); tfaCdTimer = null; }
          if (!tfaOtpState || !sec) return;
          tfaOtpState.cd = Math.max(0, Math.round(sec));
          tfaCdTimer = setInterval(() => {
            if (!tfaOtpState) { clearInterval(tfaCdTimer); tfaCdTimer = null; return; }
            tfaOtpState.cd = Math.max(0, tfaOtpState.cd - 1);
            const rb = card.querySelector("[data-tfa-resend]");
            if (rb) {
              rb.textContent = tfaOtpState.cd > 0 ? ("Gửi lại (" + tfaOtpState.cd + "s)") : "Gửi lại OTP";
              rb.disabled = tfaOtpState.cd > 0;
              rb.style.opacity = tfaOtpState.cd > 0 ? ".5" : "1";
            }
            if (tfaOtpState.cd <= 0) { clearInterval(tfaCdTimer); tfaCdTimer = null; }
          }, 1000);
        };
        const runTfa = (wantOn, otp = "", bypassConfirm = false) => {
          if (!tfaCtrl || !tfaMod) return flash("Chưa tải được mô-đun Bảo mật 2 lớp.", true);
          const req = wantOn ? tfaCtrl.turnOn(otp, bypassConfirm) : tfaCtrl.turnOff(otp, bypassConfirm);
          req.then(() => {
            tfaOtpState = null; if (tfaCdTimer) { clearInterval(tfaCdTimer); tfaCdTimer = null; }
            tfaOn = tfaCtrl.getStatus() === tfaMod.TFAStatus.ON;
            draw(wantOn ? "Đã bật Bảo mật 2 lớp thành công." : "Đã tắt Bảo mật 2 lớp thành công.");
          }).catch((e) => {
            const code = e && e.code;
            const E = tfaMod.Errors || {};
            const phone = e?.data?.phone || tfaCtrl.getActivePhone?.() || stState?.user?.phoneNumber || "";
            const intro = stripHtml(e?.data?.introduction?.formatted);
            if (code === E.OPEN_CONFIRM_SEND_OTP) {
              tfaOtpState = { wantOn, needInput: false, desc: "Gửi mã xác thực OTP về số " + (phone || "đăng ký") + " để " + (wantOn ? "bật" : "tắt") + " Bảo mật 2 lớp?", cd: 0 };
              draw();
            } else if ([E.OPEN_CONFIRM_OTP_CODE, E.OPEN_CONFIRM_OTP_CODE_MANUAL, E.REQUIRE_OTP_OFF_2FA_SETTING, E.SMS_QUOTA_LIMIT_EXCEEDED].includes(code)) {
              const sec = code === E.OPEN_CONFIRM_OTP_CODE_MANUAL ? 0 : (tfaCtrl.getCountDownRequireOTP?.(phone) || 60);
              tfaOtpState = { wantOn, needInput: true, desc: intro || ("Nhập mã OTP đã gửi về " + (phone || "điện thoại") + ":"), cd: Math.round(sec) };
              draw(e?.message || "");
              startTfaCd(sec);
            } else {
              flash(e?.message || "Mã OTP không đúng hoặc thao tác thất bại.", true);
            }
          });
        };

        card.querySelector('[data-act="tfa"]')?.addEventListener("click", () => runTfa(!tfaOn, "", false));
        card.querySelector('[data-tfa-send]')?.addEventListener("click", () => tfaOtpState && runTfa(tfaOtpState.wantOn, "", true));
        card.querySelector('[data-tfa-submit]')?.addEventListener("click", () => {
          const v = (card.querySelector('[data-tfa-otp]')?.value || "").trim();
          if (!v) return flash("Vui lòng nhập mã OTP.", true);
          if (tfaOtpState) runTfa(tfaOtpState.wantOn, v, false);
        });
        card.querySelector('[data-tfa-resend]')?.addEventListener("click", () => tfaOtpState && runTfa(tfaOtpState.wantOn, "", true));
        card.querySelector('[data-tfa-cancel]')?.addEventListener("click", () => {
          tfaOtpState = null; if (tfaCdTimer) { clearInterval(tfaCdTimer); tfaCdTimer = null; }
          tfaOn = Boolean(tfaCtrl && tfaCtrl.getStatus() === tfaMod?.TFAStatus?.ON);
          draw();
        });

        if (typeof onBack === "function") {
          const w = document.createElement("div"); w.className = "rb-back-row";
          const btn = document.createElement("button"); btn.type = "button"; btn.className = "rb-back-btn";
          btn.textContent = "← Quay trở về";
          btn.onclick = () => onBack();
          w.appendChild(btn); card.appendChild(w);
        }
        entries.scrollTop = entries.scrollHeight;
      };

      if (window.$zconfig && typeof window.$zconfig.checkAutoLaunchEnable === "function") {
        window.$zconfig.checkAutoLaunchEnable().then((en) => {
          autoLaunch = !!en; if (cfg) cfg.setLaunch(autoLaunch);
          const sw = card.querySelector('[data-act="launch"] .rb-st-sw');
          if (sw) { sw.classList.toggle("on", autoLaunch); sw.setAttribute("aria-checked", String(autoLaunch)); }
        }).catch(() => {});
      }
      draw();
    }

    return { renderSettingAccount };
  };
})();
