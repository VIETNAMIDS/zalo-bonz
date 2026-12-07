function 注入主界面玻璃(html, avatarDataUri) {
  const cleanHtml = html
    .replace(/<style id="rb-app-splash-style">[\s\S]*?<\/style>\s*/g, "")
    .replace(/<div id="rb-app-splash">[\s\S]*?<\/div>\s*<script id="rb-app-splash-script">[\s\S]*?<\/script>\s*/g, "")
    .replace(/<style id="rb-main-glass-style">[\s\S]*?<\/style>\s*/g, "")
    .replace(/<script id="rb-main-glass-script">[\s\S]*?<\/script>\s*/g, "");

  const mainGlassCss = require("./main-glass-css-a") + "\n" + require("./main-glass-css-b");

  const mainGlassScript = `<script id="rb-main-glass-script">
(() => {
  const AVATAR = ${JSON.stringify(avatarDataUri || "")};
  window.__rbAvatar = AVATAR;
  function parseUserName() {
    const t = (document.title || "").trim();
    const parts = t.split(" - ");
    return parts.length >= 2 ? parts.slice(1).join(" - ").trim() : "";
  }
  function formatClock() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    return hh + ":" + mm + " · " + dd + "/" + mo + "/" + d.getFullYear();
  }
  function syncBotAvatar() {
    if (!AVATAR) return;
    document.querySelectorAll(".rb-local-avatar").forEach((el) => {
      if (!el.style.backgroundImage) {
        el.style.backgroundImage = 'url("' + AVATAR + '")';
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center";
        el.textContent = "";
      }
    });
  }
  function renderWelcomeHero() {
    syncBotAvatar();
    let hello = document.getElementById("ruaxbonz-hello");
    if (!hello) {
      const onboard = document.querySelector(".chat-onboard");
      if (!onboard) return;
      hello = document.createElement("div");
      hello.id = "ruaxbonz-hello";
      onboard.appendChild(hello);
    }
    if (hello.dataset.rbHero === "1") {
      const clk = hello.querySelector(".rb-w-clock");
      if (clk) clk.textContent = formatClock();
      const tBtn = hello.querySelector("[data-rb-turbo]");
      if (tBtn) {
        const on = document.documentElement.classList.contains("rb-low-power");
        tBtn.dataset.on = on ? "1" : "0";
        const lbl = tBtn.querySelector(".rb-w-turbo-lbl");
        if (lbl) lbl.textContent = on ? "Siêu mượt: Đang bật" : "Siêu mượt: Đang tắt";
      }
      return;
    }
    hello.dataset.rbHero = "1";
    const name = parseUserName();
    const on = document.documentElement.classList.contains("rb-low-power");
    hello.innerHTML =
      (AVATAR ? '<div class="rb-w-orb"><img src="' + AVATAR + '" alt="ruaxbonz"></div>' : '') +
      '<div class="rb-w-brand">ruaxbonz</div>' +
      '<div class="rb-w-sub">Zalo PC v25.2.2 · Apple Liquid Glass</div>' +
      '<div class="rb-w-greet">' + (name ? ('Xin chào, ' + name.replace(/[<>&"]/g, "")) : 'Chào mừng trở lại') + '</div>' +
      '<div class="rb-w-clock">' + formatClock() + '</div>' +
      '<div class="rb-w-badges"><span>Siêu mượt</span><span>Siêu an toàn</span><span>Siêu bảo mật</span></div>' +
      '<div class="rb-w-actions">' +
        '<button type="button" class="rb-w-btn rb-w-btn-primary" data-rb-bot>Mở Bot local</button>' +
        '<button type="button" class="rb-w-btn" data-rb-turbo data-on="' + (on ? "1" : "0") + '"><i class="rb-w-dot"></i><span class="rb-w-turbo-lbl">' + (on ? "Siêu mượt: Đang bật" : "Siêu mượt: Đang tắt") + '</span></button>' +
      '</div>' +
      '<div class="rb-w-hint">Chọn một cuộc trò chuyện bên trái để bắt đầu</div>';
    const botBtn = hello.querySelector("[data-rb-bot]");
    if (botBtn) {
      botBtn.addEventListener("click", () => {
        const row = document.querySelector(".rb-local-thread");
        if (row) row.click();
      });
    }
    const turboBtn = hello.querySelector("[data-rb-turbo]");
    if (turboBtn) {
      turboBtn.addEventListener("click", () => {
        if (window.__rbPerf && typeof window.__rbPerf.toggle === "function") {
          window.__rbPerf.toggle();
          renderWelcomeHero();
        }
      });
    }
  }
  let _rbWpReq = null;
  const wpMod = (id) => {
    if (!_rbWpReq && window.webpackJsonp && window.webpackJsonp.push !== Array.prototype.push) {
      const k = "ruaxbonz/lock-guard";
      try { window.webpackJsonp.push([[], { [k]: (_m, _e, r) => { _rbWpReq = r; } }, [[k]]]); } catch {}
    }
    if (!_rbWpReq || !_rbWpReq.m || !_rbWpReq.m[id]) return null;
    try { return _rbWpReq(id); } catch { return null; }
  };
  const asciiCode = (s) => s.split("").map((c) => c.charCodeAt(0)).reduce((a, b) => a + "" + b);
  const lockKey = () => {
    const uid = wpMod("emRR")?.default?.getState?.()?.user?.userId || wpMod("PoHQ")?.p?.getSessionUserId?.() || "u";
    return "rb_lock_guard_" + uid;
  };
  const readLockState = () => { try { return JSON.parse(localStorage.getItem(lockKey()) || "{}") || {}; } catch { return {}; } };
  const writeLockState = (st) => { try { localStorage.setItem(lockKey(), JSON.stringify(st)); } catch {} };
  const verifyLockPass = (val) => {
    const cfg = wpMod("Enw1")?.g, crypt = wpMod("GbHB")?.a, st = wpMod("emRR")?.default;
    const uid = st?.getState?.()?.user?.userId || wpMod("PoHQ")?.p?.getSessionUserId?.() || "";
    const stored = cfg?.getPassCode?.()?.passCode;
    if (!cfg || !crypt || !stored) return null;
    const asc = asciiCode(val);
    return crypt.encrypt(asc, uid, true) == stored || crypt.encryptcl(asc) == stored;
  };
  let lockCdTimer = 0;
  function enhanceLockScreen() {
    const lockEl = document.querySelector(".app-lock");
    if (!lockEl) {
      if (lockCdTimer) { clearInterval(lockCdTimer); lockCdTimer = 0; }
      return;
    }
    const logoWrap = lockEl.querySelector(".app-lock__logo");
    if (logoWrap && !logoWrap.querySelector(".rb-lk-orb")) {
      const orb = document.createElement("div");
      orb.className = "rb-lk-orb";
      orb.innerHTML = '<div class="rb-lk-r1"></div><div class="rb-lk-r2"></div>' + (AVATAR ? '<img src="' + AVATAR + '" alt="ruaxbonz">' : '');
      const brand = document.createElement("div");
      brand.className = "rb-lk-brand";
      brand.textContent = "ruaxbonz";
      const tag = document.createElement("div");
      tag.className = "rb-lk-tag";
      tag.textContent = "Khóa màn hình · Bảo mật";
      logoWrap.append(orb, brand, tag);
    }
    const inp = lockEl.querySelector("#passcode");
    const box = lockEl.querySelector(".app-lock__main__input");
    const btn = box ? box.querySelector("a") : null;
    const alertBox = lockEl.querySelector(".app-lock__main__alert");
    if (!inp || !btn || lockEl.dataset.rbGuard === "1") return;
    lockEl.dataset.rbGuard = "1";
    try { inp.removeAttribute("maxlength"); inp.maxLength = 32; } catch {}

    let msgEl = lockEl.querySelector(".rb-lk-alert");
    if (!msgEl && box) {
      msgEl = document.createElement("div");
      msgEl.className = "rb-lk-alert";
      box.after(msgEl);
    }
    if (alertBox) alertBox.style.display = "none";

    const syncUi = () => {
      const st = readLockState();
      const rem = st.lockUntil ? Math.ceil((st.lockUntil - Date.now()) / 1000) : 0;
      if (rem > 0) {
        inp.disabled = true; inp.classList.add("disableBtn"); btn.classList.add("disableBtn");
        const mm = String(Math.floor(rem / 60)).padStart(2, "0");
        const ss = String(rem % 60).padStart(2, "0");
        if (msgEl) msgEl.textContent = "Nhập sai quá nhiều! Đã khóa " + mm + ":" + ss + " (" + rem + "s · sai thêm +100s)";
        return true;
      }
      inp.disabled = false; inp.classList.remove("disableBtn");
      if ((inp.value || "").length >= 4) btn.classList.remove("disableBtn");
      if (st.fails > 0 && st.fails < 5 && msgEl && !msgEl.textContent) {
        msgEl.textContent = "Sai mã khóa! Còn " + (5 - st.fails) + " lần thử (5 lần khóa 100s)";
      } else if (st.fails >= 5 && msgEl) {
        msgEl.textContent = "Hết thời gian khóa! Nhập lại — nếu sai thêm 1 lần sẽ khóa +" + ((st.fails - 4) * 100) + "s";
      }
      return false;
    };
    const ensureTimer = () => {
      if (lockCdTimer) clearInterval(lockCdTimer);
      if (syncUi()) lockCdTimer = setInterval(() => { if (!syncUi()) { clearInterval(lockCdTimer); lockCdTimer = 0; inp.focus(); } }, 250);
    };
    ensureTimer();

    inp.addEventListener("input", () => {
      if (readLockState().lockUntil > Date.now()) return;
      if ((inp.value || "").length >= 4) btn.classList.remove("disableBtn");
      else btn.classList.add("disableBtn");
    });

    const handleAttempt = (ev) => {
      const st = readLockState();
      if (st.lockUntil && st.lockUntil > Date.now()) {
        ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
        ensureTimer(); return;
      }
      const val = inp.value || "";
      if (!val) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); return; }
      const ok = verifyLockPass(val);
      if (ok === true) {
        writeLockState({ fails: 0, lockUntil: 0 });
        if (val.length !== 4) {
          ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
          const store = wpMod("emRR")?.default;
          const act = wpMod("97kL")?.GeneralActions?.APP_LOCK_STATUS_CHANGED;
          if (store && act) store.dispatch({ type: act, payload: { isAppLock: false, convLock: false } });
        }
        return;
      }
      if (ok === false) {
        ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
        const nextFails = (Number(st.fails) || 0) + 1;
        inp.value = ""; btn.classList.add("disableBtn");
        if (box) { box.classList.remove("rb-lk-shake"); void box.offsetWidth; box.classList.add("rb-lk-shake"); }
        if (nextFails >= 5) {
          const sec = nextFails === 5 ? 100 : 100 + (nextFails - 5) * 100;
          writeLockState({ fails: nextFails, lockUntil: Date.now() + sec * 1000 });
          ensureTimer();
        } else {
          writeLockState({ fails: nextFails, lockUntil: 0 });
          if (msgEl) msgEl.textContent = "Sai mã khóa (" + nextFails + "/5)! Còn " + (5 - nextFails) + " lần trước khi khóa 100s";
          inp.focus();
        }
      }
    };
    btn.addEventListener("click", handleAttempt, true);
    lockEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.keyCode === 13) handleAttempt(ev);
    }, true);
    setTimeout(() => { if (!syncUi()) inp.focus(); }, 60);
  }
  function enhanceResOverview() {
    const ov = document.querySelector(".disk-overview-container");
    if (!ov || ov.querySelector(".rb-rm-hero")) return;
    const h = document.createElement("div");
    h.className = "rb-rm-hero";
    h.innerHTML =
      '<div class="rb-rm-orb"><i></i>' + (AVATAR ? '<img src="' + AVATAR + '" alt="ruaxbonz">' : '') + '</div>' +
      '<div><div class="rb-rm-htitle">Dữ liệu ruaxbonz</div><div class="rb-rm-hsub">Apple Liquid Glass · Quản lý bộ nhớ</div></div>' +
      '<span class="rb-rm-pill">Siêu gọn · Bảo mật</span>';
    ov.prepend(h);
  }
  window.addEventListener("DOMContentLoaded", () => {
    renderWelcomeHero();
    enhanceLockScreen();
    enhanceResOverview();
    setInterval(renderWelcomeHero, 1200);
    setInterval(() => { enhanceLockScreen(); enhanceResOverview(); }, 180);
  });
})();
</script>`;

  const splashStyle = `<style id="rb-app-splash-style">
  @keyframes rb-sp-spin { to { transform: rotate(360deg); } }
  @keyframes rb-sp-spin-r { to { transform: rotate(-360deg); } }
  @keyframes rb-sp-pulse { 0%,100% { transform: scale(.94); opacity: .55; } 50% { transform: scale(1.12); opacity: .95; } }
  @keyframes rb-sp-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes rb-sp-shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(220%); } }
  #rb-app-splash {
    position: fixed !important;
    inset: 0 !important;
    z-index: 2147483647 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background:
      radial-gradient(circle at 20% 16%, rgba(139, 92, 246, 0.36), transparent 44%),
      radial-gradient(circle at 84% 84%, rgba(14, 165, 233, 0.30), transparent 48%),
      radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.08), transparent 60%),
      linear-gradient(160deg, #0d1426 0%, #070b14 100%) !important;
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif !important;
    color: #f8fafc !important;
    user-select: none !important;
    opacity: 1 !important;
    transform: scale(1) !important;
    transition: opacity .42s ease, transform .42s ease !important;
  }
  #rb-app-splash.is-hide {
    opacity: 0 !important;
    transform: scale(1.03) !important;
    pointer-events: none !important;
  }
  #rb-app-splash .rb-sp-card {
    width: min(430px, 88vw);
    padding: 36px 32px 30px;
    border-radius: 30px;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.03) 100%);
    backdrop-filter: blur(28px) saturate(185%);
    -webkit-backdrop-filter: blur(28px) saturate(185%);
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 32px 72px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.36);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 14px;
    box-sizing: border-box;
  }
  #rb-app-splash .rb-sp-orb {
    position: relative;
    width: 128px;
    height: 128px;
    display: grid;
    place-items: center;
    animation: rb-sp-float 2.8s ease-in-out infinite;
  }
  #rb-app-splash .rb-sp-aura {
    position: absolute;
    inset: -14px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(139, 92, 246, 0.45), rgba(14, 165, 233, 0.22) 54%, transparent 72%);
    animation: rb-sp-pulse 2.2s ease-in-out infinite;
  }
  #rb-app-splash .rb-sp-ring1 {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2.5px solid rgba(255, 255, 255, 0.08);
    border-top-color: #a78bfa;
    border-right-color: #38bdf8;
    animation: rb-sp-spin 1.05s cubic-bezier(.4,.1,.2,.9) infinite;
    box-shadow: 0 0 26px rgba(139, 92, 246, 0.45);
  }
  #rb-app-splash .rb-sp-ring2 {
    position: absolute;
    inset: 8px;
    border-radius: 50%;
    border: 1.5px solid rgba(255, 255, 255, 0.06);
    border-bottom-color: #e879f9;
    border-left-color: #7dd3fc;
    animation: rb-sp-spin-r 1.75s linear infinite;
  }
  #rb-app-splash .rb-sp-orb img {
    width: 92px;
    height: 92px;
    border-radius: 50%;
    object-fit: cover;
    position: relative;
    z-index: 2;
    border: 1.5px solid rgba(220, 200, 255, 0.55);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
  #rb-app-splash .rb-sp-title {
    font-size: 27px;
    font-weight: 800;
    letter-spacing: 0.4px;
    background: linear-gradient(135deg, #ffffff 0%, #ddd6fe 52%, #7dd3fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  #rb-app-splash .rb-sp-sub {
    font-size: 12px;
    font-weight: 500;
    color: rgba(203, 213, 225, 0.86);
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    margin-top: -4px;
  }
  #rb-app-splash .rb-sp-bar {
    position: relative;
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.10);
    overflow: hidden;
    margin-top: 4px;
  }
  #rb-app-splash .rb-sp-fill {
    position: relative;
    height: 100%;
    width: 14%;
    border-radius: 999px;
    background: linear-gradient(90deg, #8b5cf6 0%, #38bdf8 60%, #7dd3fc 100%);
    box-shadow: 0 0 16px rgba(56, 189, 248, 0.55);
    transition: width .32s ease;
    overflow: hidden;
  }
  #rb-app-splash .rb-sp-fill::after {
    content: "";
    position: absolute;
    inset: 0;
    width: 45%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent);
    animation: rb-sp-shimmer 1.1s linear infinite;
  }
  #rb-app-splash .rb-sp-status {
    font-size: 12.5px;
    color: rgba(203, 213, 225, 0.88);
    min-height: 18px;
  }
  #rb-app-splash .rb-sp-tags {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 2px;
  }
  #rb-app-splash .rb-sp-tags span {
    font-size: 11px;
    font-weight: 600;
    padding: 4px 11px;
    border-radius: 999px;
    color: #e0f2fe;
    background: rgba(14, 165, 233, 0.14);
    border: 1px solid rgba(125, 211, 252, 0.34);
  }
</style>`;

  const splashBody = `<div id="rb-app-splash"><div class="rb-sp-card"><div class="rb-sp-orb"><div class="rb-sp-aura"></div><div class="rb-sp-ring1"></div><div class="rb-sp-ring2"></div>${avatarDataUri ? '<img src="' + avatarDataUri + '" alt="ruaxbonz">' : ''}</div><div class="rb-sp-title">ruaxbonz.com</div><div class="rb-sp-sub">Zalo PC v25.2.2 · Apple Liquid Glass</div><div class="rb-sp-bar"><div class="rb-sp-fill" id="rb-sp-fill"></div></div><div class="rb-sp-status" id="rb-sp-status">Đang vào ứng dụng Zalo…</div><div class="rb-sp-tags"><span>Siêu mượt</span><span>Siêu an toàn</span><span>Siêu bảo mật</span></div></div></div><script id="rb-app-splash-script">
(() => {
  const bootStart = Date.now();
  let readyAt = 0;
  let done = false;
  const setProg = (pct, text) => {
    const f = document.getElementById("rb-sp-fill");
    const s = document.getElementById("rb-sp-status");
    if (f) f.style.width = pct + "%";
    if (s && text) s.textContent = text;
  };
  const dismiss = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    setProg(100, "Đang vào ứng dụng Zalo…");
    setTimeout(() => {
      const sp = document.getElementById("rb-app-splash");
      if (sp) sp.classList.add("is-hide");
      setTimeout(() => {
        const sp2 = document.getElementById("rb-app-splash");
        if (sp2) sp2.remove();
        const st = document.getElementById("rb-app-splash-style");
        if (st) st.remove();
      }, 460);
    }, 220);
  };
  const timer = setInterval(() => {
    const now = Date.now();
    const total = now - bootStart;
    const app = document.getElementById("app");
    const appReady = !!(app && getComputedStyle(app).display !== "none" && (document.getElementById("sidebarNav") || document.getElementById("main-tab")));
    if (!appReady) {
      const p = Math.min(62, 16 + Math.floor(total / 80));
      setProg(p, "Đang vào ứng dụng Zalo…");
      if (total >= 12000) dismiss();
      return;
    }
    if (!readyAt) {
      readyAt = now;
      setProg(74, "Đang vào ứng dụng Zalo…");
      return;
    }
    const afterReady = now - readyAt;
    if (afterReady < 550) {
      setProg(82, "Đang vào ứng dụng Zalo…");
    } else if (afterReady < 1100) {
      setProg(94, "Đang vào ứng dụng Zalo…");
    } else {
      dismiss();
    }
  }, 100);
})();
</script>`;

  let withSplash = cleanHtml;
  if (/<\/head>/i.test(withSplash)) {
    withSplash = withSplash.replace(/<\/head>/i, splashStyle + "\n</head>");
  } else {
    withSplash = splashStyle + "\n" + withSplash;
  }
  if (/<body[^>]*>/i.test(withSplash)) {
    withSplash = withSplash.replace(/<body[^>]*>/i, (tag) => tag + splashBody);
  } else {
    withSplash = splashBody + withSplash;
  }

  const block = '\n<style id="rb-main-glass-style">' + mainGlassCss + "</style>\n" + mainGlassScript + "\n";
  if (/<\/body>\s*<\/html>\s*$/i.test(withSplash)) {
    return withSplash.replace(/(<\/body>\s*<\/html>\s*)$/i, (closing) => block + closing);
  }
  return withSplash + block;
}


module.exports = { 注入主界面玻璃 };
