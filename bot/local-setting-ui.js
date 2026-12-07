(() => {
  const CSS_ID = "rb-setting-ui-style";
  function injectStyle() {
    if (document.getElementById(CSS_ID)) return;
    const st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = `
      .rb-st-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px; border-radius: 10px; background: rgba(8,12,20,.65); border: 1px solid rgba(255,255,255,.08); margin: 4px 0 10px; }
      .rb-st-tab { padding: 7px 10px !important; min-height: 30px !important; border-radius: 8px !important; border: 0 !important; background: transparent !important; color: rgba(148,163,184,.9) !important; font-size: 12px !important; font-weight: 600; cursor: pointer; transition: background .15s ease, color .15s ease; }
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
      const uid = (stInst && stInst.userScopedPrefix) || "";
      const cfg = mod("Enw1")?.g || null;
      const langMod = mod("c51z")?.a || null;
      const idxMod = mod("1pet") || null;
      const tfaMod = mod("fi7C") || null;
      const authMod = mod("X4fA")?.default || null;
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
      let hasPassLock = Boolean(cfg && cfg.getPassCode && cfg.getPassCode()?.passCode);
      const tfaCtrl = (() => { try { return tfaMod && typeof tfaMod.default === "function" ? tfaMod.default() : null; } catch { return null; } })();
      let tfaOn = Boolean(tfaCtrl && tfaMod && tfaCtrl.getStatus() === tfaMod.TFAStatus?.ON);
      const showTfa = Boolean(tfaMod && (!tfaMod.isTFAEnabled || tfaMod.isTFAEnabled()));
      const avImg = document.querySelector(".nav__tabs__zalo img, .zavatar img")?.src || "";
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
            '<input class="rb-st-inp" type="password" data-pw-old placeholder="Mật khẩu hiện tại (bỏ trống nếu chưa có)">' +
            '<input class="rb-st-inp" type="password" data-pw-new placeholder="Mật khẩu mới">' +
            '<input class="rb-st-inp" type="password" data-pw-re placeholder="Nhập lại mật khẩu mới">' +
            '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-pw-save>Cập nhật mật khẩu</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
          '</div>'
        ) : "";

        const lockFormHtml = openForm === "lock" ? (
          hasPassLock ? (
            '<div class="rb-st-form">' +
              '<input class="rb-st-inp" type="password" data-lk-cur placeholder="Nhập mã khóa hiện tại để tắt">' +
              '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-lk-off>Tắt mã khóa</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
            '</div>'
          ) : (
            '<div class="rb-st-form">' +
              '<input class="rb-st-inp" type="password" data-lk-new placeholder="Nhập mã khóa mới (tối thiểu 4 ký tự)">' +
              '<input class="rb-st-inp" type="password" data-lk-re placeholder="Xác nhận mã khóa mới">' +
              '<div class="rb-st-fbtns"><button type="button" class="rb-st-btn-ok" data-lk-on>Bật khóa màn hình</button><button type="button" class="rb-st-btn-no" data-form-close>Hủy</button></div>' +
            '</div>'
          )
        ) : "";

        const securityHtml =
          '<div class="rb-st-sec">' +
            '<div class="rb-st-lbl">Mật khẩu đăng nhập</div>' +
            '<div class="rb-st-box">' +
              '<div class="rb-st-row" data-act="pw"><span>Đổi mật khẩu</span><span class="rb-st-val">' + chev + '</span></div>' +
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
              '</div>' +
            '</div>'
          ) : "");

        card.innerHTML =
          '<div class="rb-upd-head">' +
            '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
              (avImg ? '<img src="' + avImg + '" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.22)">' : '') +
              '<span class="rb-upd-title">Cài đặt tài khoản</span>' +
            '</div>' +
            '<span class="rb-upd-badge" data-new="' + (cfg ? "0" : "1") + '"><i></i>' + (uid ? ("ID " + uid.slice(0, 10)) : (cfg ? "Đồng bộ real" : "Chưa sẵn sàng")) + '</span>' +
          '</div>' +
          '<div class="rb-st-tabs">' +
            '<button type="button" class="rb-st-tab' + (activeTab === "general" ? " on" : "") + '" data-tab="general">1. Cài đặt chung</button>' +
            '<button type="button" class="rb-st-tab' + (activeTab === "security" ? " on" : "") + '" data-tab="security">2. Tài khoản &amp; Bảo mật</button>' +
          '</div>' +
          (activeTab === "general" ? generalHtml : securityHtml) +
          '<div class="rb-st-foot-msg" data-stmsg></div>';

        const msgEl = card.querySelector("[data-stmsg]");
        const flash = (txt, err) => {
          if (!msgEl) return;
          msgEl.style.color = err ? "#fca5a5" : "#86efac";
          msgEl.textContent = txt;
        };
        if (statusTxt) flash(statusTxt, isErr);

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
          const oldPw = card.querySelector('[data-pw-old]')?.value || "";
          const newPw = card.querySelector('[data-pw-new]')?.value || "";
          const rePw = card.querySelector('[data-pw-re]')?.value || "";
          if (!newPw || newPw !== rePw) return flash("Mật khẩu mới và nhập lại không khớp.", true);
          if (!authMod || !authMod.updatePassword) {
            if (modalMgr && idxMod?.ModalIdentitiesDefine?.CHANGE_PW) {
              modalMgr.openModal({ windowId: "1", name: idxMod.ModalIdentitiesDefine.CHANGE_PW, params: {} });
              return flash("Đã mở cửa sổ Đổi mật khẩu gốc của Zalo.");
            }
            return flash("Chưa tải được mô-đun đổi mật khẩu.", true);
          }
          try {
            await authMod.updatePassword(authMod.getZaloClientID(), oldPw, newPw, rePw);
            openForm = "";
            draw("Đổi mật khẩu thành công.");
          } catch (err) {
            flash("Lỗi đổi mật khẩu" + (err && err.error_code ? (" (mã " + err.error_code + ")") : " — kiểm tra lại mật khẩu."), true);
          }
        });

        card.querySelector('[data-lk-on]')?.addEventListener("click", () => {
          const c1 = card.querySelector('[data-lk-new]')?.value || "";
          const c2 = card.querySelector('[data-lk-re]')?.value || "";
          if (c1.length < 4) return flash("Mã khóa tối thiểu 4 ký tự.", true);
          if (c1 !== c2) return flash("Hai mã khóa không khớp.", true);
          if (!cfg || !cryptMod || !uid) return flash("Chưa kết nối được bộ mã hóa khóa Zalo.", true);
          try {
            cfg.setPassCode(cryptMod.encrypt(asciiCode(c1), uid, true), true);
            hasPassLock = true; openForm = "";
            draw("Đã bật khóa màn hình ruaxbonz (Ctrl + L).");
          } catch { flash("Không lưu được mã khóa.", true); }
        });

        card.querySelector('[data-lk-off]')?.addEventListener("click", () => {
          const cur = card.querySelector('[data-lk-cur]')?.value || "";
          if (!cfg || !cryptMod || !uid) return flash("Chưa kết nối được bộ mã hóa khóa Zalo.", true);
          const stored = cfg.getPassCode()?.passCode;
          const asc = asciiCode(cur);
          const match = cryptMod.encrypt(asc, uid, true) == stored || cryptMod.encryptcl(asc) == stored;
          if (!match) return flash("Mã khóa hiện tại không đúng.", true);
          cfg.setPassCode(cryptMod.encrypt(asc, uid, true), false);
          hasPassLock = false; openForm = "";
          draw("Đã tắt khóa màn hình ruaxbonz.");
        });

        card.querySelector('[data-act="tfa"]')?.addEventListener("click", () => {
          if (!tfaCtrl || !tfaMod) return flash("Chưa tải được mô-đun Bảo mật 2 lớp.", true);
          const next = !tfaOn;
          const fn = next ? tfaCtrl.turnOn() : tfaCtrl.turnOff();
          fn.then(() => {
            tfaOn = tfaCtrl.getStatus() === tfaMod.TFAStatus.ON;
            draw(next ? "Đã bật Bảo mật 2 lớp." : "Đã tắt Bảo mật 2 lớp.");
          }).catch((e) => {
            const code = e && e.code;
            const otpName = idxMod?.ModalIdentitiesDefine?.TWO_FACTOR_AUTHENTICATION_OTP;
            if (modalMgr && otpName && code) {
              const step = code === tfaMod.Errors?.OPEN_CONFIRM_SEND_OTP ? 1 : (code === tfaMod.Errors?.OPEN_CONFIRM_OTP_CODE_MANUAL ? 3 : 2);
              modalMgr.openModal({ windowId: "1", name: otpName, params: { step, contentOnly: false } });
              flash("Đã mở xác thực OTP để hoàn tất Bảo mật 2 lớp.");
            } else {
              flash("Không thể thay đổi Bảo mật 2 lớp lúc này.", true);
            }
          });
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
