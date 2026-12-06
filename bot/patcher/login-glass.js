function 修补登录页面(source, avatarDataUri) {
  const loginCss = require("./login-glass-css-a") + "\n" + require("./login-glass-css-b");
  const loginScript = `<script id="rb-login-glass-script">
(() => {
  const AVATAR = ${JSON.stringify(avatarDataUri || "")};
  function ensureSheen() {
    if (!document.body) return;
    if (!document.getElementById("rb-login-sheen")) {
      const sheen = document.createElement("div");
      sheen.id = "rb-login-sheen";
      document.body.prepend(sheen);
      window.addEventListener("pointermove", (e) => {
        sheen.style.setProperty("--rb-mx", e.clientX + "px");
        sheen.style.setProperty("--rb-my", e.clientY + "px");
      }, { passive: true });
    }
    if (!document.getElementById("rb-mac-topbar")) {
      const top = document.createElement("div");
      top.id = "rb-mac-topbar";
      top.textContent = "ruaxbonz · Zalo PC v25.2.2";
      document.body.appendChild(top);
    }
    if (!document.getElementById("rb-mac-dock")) {
      const dock = document.createElement("div");
      dock.id = "rb-mac-dock";
      dock.innerHTML =
        '<span class="rb-dock-dot"></span>' +
        '<span class="rb-dock-brand">ruaxbonz.com</span>' +
        '<span class="rb-dock-sep">·</span><span>Siêu mượt</span>' +
        '<span class="rb-dock-sep">·</span><span>Siêu an toàn</span>' +
        '<span class="rb-dock-sep">·</span><span>Siêu bảo mật</span>';
      document.body.appendChild(dock);
    }
  }
  function isDisplayedEl(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    return el.getClientRects().length > 0;
  }
  let rbRunning = false;
  let rbObserver = null;

  function enhanceLogin() {
    if (rbRunning) return;
    rbRunning = true;
    if (rbObserver) rbObserver.disconnect();
    try {
      enhanceLoginInner();
    } finally {
      rbRunning = false;
      const target = document.getElementById("app");
      if (rbObserver) {
        if (target) rbObserver.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
        if (document.body) rbObserver.observe(document.body, { childList: true });
      }
    }
  }

  function enhanceLoginInner() {
    ensureSheen();
    const appEl = document.getElementById("app") || document.body;
    const rawQr = appEl.querySelector(".login-qr__frame-qr");
    const qr = rawQr && isDisplayedEl(rawQr) ? rawQr : null;
    const container = appEl.querySelector(".login-page__content, .mobile-login-page") || appEl.firstElementChild || appEl;

    const pwdInput = !qr ? appEl.querySelector('input[type="password"]') : null;
    if (pwdInput && isDisplayedEl(pwdInput)) {
      document.documentElement.classList.remove("rb-wide-qr", "rb-confirm-state");
      document.documentElement.classList.add("rb-pwd-state");
      document.querySelectorAll(".rb-glass-qr-heading").forEach((el) => el.classList.remove("rb-glass-qr-heading"));
      document.querySelectorAll(".rb-hide-in-wide").forEach((el) => el.classList.remove("rb-hide-in-wide"));
      document.querySelectorAll(".rb-confirm-glass-card").forEach((el) => el.classList.remove("rb-confirm-glass-card"));
      const oldLeft = document.getElementById("rb-login-left");
      if (oldLeft) oldLeft.remove();
      const oldPill = document.getElementById("rb-confirm-pill");
      if (oldPill) oldPill.remove();
      if (!document.querySelector(".rb-pwd-glass-card")) {
        let formCard = pwdInput.closest("form") || pwdInput.parentElement;
        while (formCard && formCard.parentElement && formCard.parentElement !== appEl && formCard.parentElement !== container) {
          if (formCard.querySelector('button, [type="submit"]') && formCard.querySelectorAll("input").length >= 2) break;
          formCard = formCard.parentElement;
        }
        if (formCard && formCard !== appEl && formCard !== document.body) {
          formCard.classList.add("rb-pwd-glass-card");
        }
      }
      const mainMenu = Array.from(document.querySelectorAll(".zmenu-body")).find((m) =>
        /Giới thiệu|About/i.test(m.textContent || "")
      );
      if (mainMenu && !mainMenu.querySelector("#rb-menu-qr-item") && !/QR/i.test(mainMenu.textContent || "")) {
        const isEn = /Language|About/i.test(mainMenu.textContent || "");
        const item = document.createElement("div");
        item.id = "rb-menu-qr-item";
        item.className = "zmenu-item";
        item.style.cssText = "padding:9px 14px;cursor:pointer;font-size:14px;color:#7dd3fc;font-weight:500;";
        item.textContent = isEn ? "Log in with QR code" : "Đăng nhập qua mã QR";
        item.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const candidates = Array.from(appEl.querySelectorAll("a, button, div, span, p")).filter((el) => {
            if (el.closest(".zmenu-body") || el.closest("#rb-mac-topbar") || el.closest("#rb-mac-dock") || el.closest("#login-splash-screen")) return false;
            const t = (el.textContent || "").trim();
            return t.length >= 2 && t.length <= 45 && /QR/i.test(t);
          });
          const target = candidates.length ? candidates[candidates.length - 1] : null;
          document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
          document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          setTimeout(() => {
            if (target) {
              const btn = target.closest("a, button, [role='button']") || target;
              btn.click();
              if (btn !== target) target.click();
            }
            enhanceLogin();
            requestAnimationFrame(enhanceLogin);
            setTimeout(enhanceLogin, 60);
          }, 20);
        });
        const aboutItem = Array.from(mainMenu.querySelectorAll(".zmenu-item")).find((el) =>
          /^(?:Giới thiệu|About)$/i.test((el.textContent || "").trim())
        );
        if (aboutItem) aboutItem.after(item);
        else mainMenu.appendChild(item);
      }
      return;
    }
    document.documentElement.classList.remove("rb-pwd-state");
    document.querySelectorAll(".rb-pwd-glass-card").forEach((el) => el.classList.remove("rb-pwd-glass-card"));

    const confirmMatches = !qr ? Array.from(appEl.querySelectorAll("div, p, span")).filter((el) => {
      if (el.closest("#login-splash-screen") || el.closest("#rb-confirm-pill")) return false;
      const t = (el.textContent || "").trim();
      return t.length > 10 && t.length < 180 && /Quét mã đăng nhập thành công|trên thiết bị di động|Scan QR successfully|on your mobile device|Confirm login/i.test(t);
    }) : [];
    const confirmTextEl = confirmMatches.length ? confirmMatches[confirmMatches.length - 1] : null;

    if (confirmTextEl) {
      document.documentElement.classList.remove("rb-wide-qr");
      document.documentElement.classList.add("rb-confirm-state");
      document.querySelectorAll(".rb-glass-qr-heading").forEach((el) => el.classList.remove("rb-glass-qr-heading"));
      document.querySelectorAll(".rb-hide-in-wide").forEach((el) => el.classList.remove("rb-hide-in-wide"));
      const oldLeft = document.getElementById("rb-login-left");
      if (oldLeft) oldLeft.remove();

      for (const el of appEl.querySelectorAll("h1, h2, h3, div, p, span")) {
        if (el.closest("#login-splash-screen") || el.closest("#rb-confirm-pill")) continue;
        const txt = (el.textContent || "").trim();
        if (el.childElementCount <= 1 && /^(?:ruaxbonz|Quét mã QR để đăng nhập|Scan QR to login|Log in with QR code)$/i.test(txt)) {
          el.classList.add("rb-hide-in-confirm");
        }
      }

      const isEnConfirm = /Scan QR successfully|mobile device|Confirm login/i.test(confirmTextEl.textContent || "");
      let card = confirmTextEl.parentElement;
      while (card && card !== appEl && card !== document.body && !card.querySelector("img")) {
        card = card.parentElement;
      }
      if (card && card !== appEl && card !== document.body) {
        card.classList.add("rb-confirm-glass-card");
        if (!document.getElementById("rb-confirm-pill")) {
          const pill = document.createElement("div");
          pill.id = "rb-confirm-pill";
          pill.innerHTML = isEnConfirm
            ? '<i></i><span>QR Scanned · Confirm login on your phone</span>'
            : '<i></i><span>Đã quét QR · Chờ xác nhận trên điện thoại</span>';
          card.prepend(pill);
        }
      }
      return;
    }

    document.documentElement.classList.remove("rb-confirm-state");
    document.querySelectorAll(".rb-confirm-glass-card").forEach((el) => el.classList.remove("rb-confirm-glass-card"));
    document.querySelectorAll(".rb-hide-in-confirm").forEach((el) => el.classList.remove("rb-hide-in-confirm"));
    const oldPill = document.getElementById("rb-confirm-pill");
    if (oldPill) oldPill.remove();

    if (!qr || !container) {
      document.documentElement.classList.remove("rb-wide-qr");
      document.querySelectorAll(".rb-glass-qr-heading").forEach((el) => el.classList.remove("rb-glass-qr-heading"));
      document.querySelectorAll(".rb-hide-in-wide").forEach((el) => el.classList.remove("rb-hide-in-wide"));
      const oldLeft = document.getElementById("rb-login-left");
      if (oldLeft) oldLeft.remove();
      return;
    }
    document.documentElement.classList.add("rb-wide-qr");

    const isEnQr = /Scan QR to login|Only for logging into/i.test(appEl.textContent || "");

    let left = document.getElementById("rb-login-left");
    const wantLang = isEnQr ? "en" : "vi";
    if (!left || left.dataset.lang !== wantLang) {
      if (!left) {
        left = document.createElement("div");
        left.id = "rb-login-left";
        document.body.appendChild(left);
      }
      left.dataset.lang = wantLang;
      left.innerHTML = isEnQr
        ? '<div class="rb-left-head">' +
            (AVATAR ? '<img src="' + AVATAR + '" alt="ruaxbonz">' : '') +
            '<div><div class="rb-brand-name">ruaxbonz</div><div class="rb-brand-sub">Zalo PC v25.2.2 · Apple Glass</div></div>' +
          '</div>' +
          '<div class="rb-brand-pills">' +
            '<span class="rb-brand-pill">Ultra Smooth</span>' +
            '<span class="rb-brand-pill">Ultra Safe</span>' +
            '<span class="rb-brand-pill">Ultra Secure</span>' +
          '</div>' +
          '<div class="rb-steps-list">' +
            '<div class="rb-step-row"><span class="rb-step-num">1</span><span>Open the app on your phone</span></div>' +
            '<div class="rb-step-row"><span class="rb-step-num">2</span><span>Tap the QR scanner icon in the search bar</span></div>' +
            '<div class="rb-step-row"><span class="rb-step-num">3</span><span>Point your camera at the QR code to log in</span></div>' +
          '</div>'
        : '<div class="rb-left-head">' +
            (AVATAR ? '<img src="' + AVATAR + '" alt="ruaxbonz">' : '') +
            '<div><div class="rb-brand-name">ruaxbonz</div><div class="rb-brand-sub">Zalo PC v25.2.2 · Apple Glass</div></div>' +
          '</div>' +
          '<div class="rb-brand-pills">' +
            '<span class="rb-brand-pill">Siêu mượt</span>' +
            '<span class="rb-brand-pill">Siêu an toàn</span>' +
            '<span class="rb-brand-pill">Siêu bảo mật</span>' +
          '</div>' +
          '<div class="rb-steps-list">' +
            '<div class="rb-step-row"><span class="rb-step-num">1</span><span>Mở ứng dụng trên điện thoại của bạn</span></div>' +
            '<div class="rb-step-row"><span class="rb-step-num">2</span><span>Chọn biểu tượng quét mã QR trên thanh tìm kiếm</span></div>' +
            '<div class="rb-step-row"><span class="rb-step-num">3</span><span>Hướng camera vào mã QR bên cạnh để đăng nhập</span></div>' +
          '</div>';
    }

    for (const el of appEl.querySelectorAll("h1, h2, h3, div, p, span")) {
      if (el.closest("#rb-login-left") || el.closest("#login-splash-screen") || el.childElementCount !== 0) continue;
      const t = (el.textContent || "").trim();
      if (/^(?:Quét mã QR để đăng nhập|Scan QR to login|Log in with QR code)$/i.test(t)) {
        el.classList.add("rb-glass-qr-heading");
        let prev = el.previousElementSibling;
        if (!prev && el.parentElement) prev = el.parentElement.previousElementSibling;
        if (prev && !prev.contains(qr) && prev.getBoundingClientRect().height < 120) {
          prev.classList.add("rb-hide-in-wide");
        }
      }
    }
    const qrCol = qr.parentElement;
    if (qrCol && qrCol !== appEl && qrCol !== document.body) {
      qrCol.classList.add("rb-qr-right-col");
      const dupPattern = /Mở ứng dụng|Chọn biểu tượng|Di chuyển camera|app on your phone|in the search bar|to scan the QR|^ruaxbonz$/i;
      for (const sib of Array.from(qrCol.children)) {
        if (sib === qr || sib.contains(qr)) continue;
        if (dupPattern.test((sib.textContent || "").trim())) sib.classList.add("rb-hide-in-wide");
      }
      if (qrCol.parentElement) {
        for (const sib of Array.from(qrCol.parentElement.children)) {
          if (sib === qrCol || sib.contains(qrCol)) continue;
          if (dupPattern.test((sib.textContent || "").trim())) sib.classList.add("rb-hide-in-wide");
        }
      }
    }

    const isVisible = (el) => {
      if (!el || !el.isConnected) return false;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.1) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    let expiredFound = false;
    for (const el of qr.querySelectorAll("div, p, span, button")) {
      if (el.closest("#rb-qr-expired-badge") || el.childElementCount !== 0) continue;
      if (/Bấm để tải lại|Reload/i.test((el.textContent || "").trim()) && isVisible(el)) {
        expiredFound = true;
      }
    }
    for (const el of appEl.querySelectorAll("div, p, span")) {
      if (el.closest("#rb-login-left") || el.closest("#login-splash-screen") || el.closest(".login-qr__frame-qr") || el.childElementCount !== 0) continue;
      if (/Mã QR đã hết hạn|QR code expired/i.test((el.textContent || "").trim())) {
        if (isVisible(el)) expiredFound = true;
        el.classList.add("rb-hide-in-wide");
      }
    }
    const existingBadge = document.getElementById("rb-qr-expired-badge");
    if (expiredFound) {
      if (!existingBadge) {
        const badge = document.createElement("div");
        badge.id = "rb-qr-expired-badge";
        badge.innerHTML = '<i></i><span>Mã QR đã hết hạn</span>';
        qr.prepend(badge);
      }
    } else if (existingBadge) {
      existingBadge.remove();
    }
  }
  window.addEventListener("DOMContentLoaded", () => {
    const statusEl = document.getElementById("rb-splash-status");
    if (statusEl) {
      const steps = ["Đang khởi động nhân bảo mật…", "Đang tải giao diện Apple Glass…", "Đang kết nối máy chủ…"];
      let idx = 0;
      const t = setInterval(() => {
        const sp = document.getElementById("login-splash-screen");
        if (!sp || getComputedStyle(sp).display === "none") { clearInterval(t); return; }
        idx = (idx + 1) % steps.length;
        statusEl.textContent = steps[idx];
      }, 950);
    }
    rbObserver = new MutationObserver(enhanceLogin);
    enhanceLogin();
    setInterval(enhanceLogin, 500);
  });
})();
</script>`;
  let out = source.replace(/<style id="zalo-glass-style">[\s\S]*?<\/style>/, '<style id="zalo-glass-style">' + loginCss + "</style>");
  out = out.replace(/<script id="rb-login-glass-script">[\s\S]*?<\/script>/, "");
  out = out.replace(/<\/body>/i, loginScript + "</body>");
  if (avatarDataUri) {
    out = out.replace(
      /(<div id="login-splash-screen"[^>]*>)(<img[^>]*src=")data:image\/svg\+xml;base64,[^"]+("[^>]*>)/,
      '$1<div class="rb-splash-orb"><div class="rb-splash-aura"></div><div class="rb-splash-ring"></div><div class="rb-splash-ring-2"></div>$2' + avatarDataUri + '$3</div><div style="font:700 26px/1.25 system-ui,sans-serif;background:linear-gradient(135deg,#fff,#ddd6fe,#7dd3fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:.8px">ruaxbonz</div><div class="rb-splash-bar"><i></i></div><div id="rb-splash-status" style="font:500 12.5px/1.3 system-ui,sans-serif;color:rgba(203,213,225,.85)">Đang khởi động nhân bảo mật…</div><div class="rb-splash-tags"><span>Siêu mượt</span><span>Siêu an toàn</span><span>Siêu bảo mật</span></div>',
    );
  }
  return out;
}


module.exports = { 修补登录页面 };
