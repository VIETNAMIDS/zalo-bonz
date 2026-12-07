const STYLE_ID = "rb-compact-glass-style";
const MARKER_ID = "rb-compact-glass";
const CLEAN = /\n?<style id="rb-compact-glass-style">[\s\S]*?<\/style>\s*<script id="rb-compact-glass">[\s\S]*?<\/script>\n?/g;

function 构建精简样式() {
  return `
  @keyframes rb-cspin { to { transform: rotate(360deg); } }
  html, body, #app, .migrate-compact-app-container {
    background:
      radial-gradient(circle at 14% 12%, rgba(56,189,248,.18), transparent 46%),
      radial-gradient(circle at 86% 85%, rgba(167,139,250,.16), transparent 48%),
      linear-gradient(155deg, #050914 0%, #0b1224 52%, #070b18 100%) !important;
    color: #f8fafc !important;
  }
  .migrate-compact-app-header {
    background: rgba(15,23,42,.58) !important;
    backdrop-filter: blur(22px) saturate(1.4);
    border-bottom: 1px solid rgba(255,255,255,.10) !important;
    height: auto !important; padding: 12px 16px !important;
  }
  .migrate-title {
    font-weight: 800 !important; letter-spacing: .2px;
    background: linear-gradient(135deg, #fff 0%, #bae6fd 65%, #ddd6fe 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .migrate-compact-app-body { padding: 16px !important; }
  .rb-cmp-hero {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 14px;
    border-radius: 16px;
    background: linear-gradient(145deg, rgba(255,255,255,.09), rgba(56,189,248,.05));
    border: 1px solid rgba(255,255,255,.15);
    box-shadow: 0 12px 30px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.20);
    backdrop-filter: blur(20px);
  }
  .rb-cmp-orb {
    position: relative; width: 46px; height: 46px; border-radius: 50%; flex-shrink: 0;
    display: grid; place-items: center; background: rgba(15,23,42,.92);
  }
  .rb-cmp-orb i {
    position: absolute; inset: -2px; border-radius: 50%;
    background: conic-gradient(from 0deg, #38bdf8, #a78bfa, #f472b6, #38bdf8);
    animation: rb-cspin 5s linear infinite; -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 0);
  }
  .rb-cmp-orb img {
    width: 38px; height: 38px; border-radius: 50%; object-fit: cover; position: relative; z-index: 2;
    border: 1px solid rgba(255,255,255,.35);
  }
  .rb-cmp-t { font-size: 14px; font-weight: 800; color: #f8fafc; }
  .rb-cmp-s { font-size: 11px; color: rgba(148,163,184,.92); margin-top: 2px; }
  .rb-cmp-pill {
    margin-left: auto; font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px;
    color: #bae6fd; background: rgba(14,165,233,.16); border: 1px solid rgba(125,211,252,.35); white-space: nowrap;
  }
  .rb-cmp-pill.done { color: #bbf7d0; background: rgba(34,197,94,.16); border-color: rgba(74,222,128,.38); }
  .rb-cmp-pill.err { color: #fecaca; background: rgba(239,68,68,.16); border-color: rgba(248,113,113,.38); }
  .percent-src-dest-info-container { height: auto !important; gap: 12px; }
  .percent-migrate {
    font-size: 42px !important; font-weight: 800 !important; line-height: 1.1 !important;
    background: linear-gradient(135deg, #fff 0%, #60a5fa 45%, #38bdf8 75%, #c084fc 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .src-dest-drive-info {
    padding: 8px 12px; border-radius: 12px; font-size: 12px;
    background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
    color: #cbd5e1 !important;
  }
  .migrate-progress-track {
    height: 12px !important; border-radius: 999px !important;
    background: rgba(15,23,42,.75) !important;
    border: 1px solid rgba(255,255,255,.10);
    box-shadow: inset 0 1px 3px rgba(0,0,0,.55); overflow: hidden;
  }
  .migrate-drive-progress-fill {
    border-radius: 999px !important;
    background: linear-gradient(90deg, #2563eb 0%, #38bdf8 55%, #a78bfa 100%) !important;
    box-shadow: 0 0 14px rgba(56,189,248,.65) !important;
  }
  .migrated-info-container {
    padding: 10px 13px; border-radius: 12px; font-size: 12.5px; color: #e2e8f0;
    background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.10);
    margin-bottom: 10px;
  }
  .alert-container > div, .alert-container .z--alert {
    border-radius: 12px !important;
    background: rgba(15,23,42,.62) !important;
    border: 1px solid rgba(125,211,252,.22) !important;
    color: #cbd5e1 !important;
  }
  .migrate-compact-app-footer {
    border-top: 1px solid rgba(255,255,255,.08);
    background: rgba(8,12,24,.45); padding: 12px 16px !important;
  }
  .migrate-compact-app-footer button {
    border-radius: 999px !important; font-weight: 600 !important;
    background: rgba(255,255,255,.08) !important;
    border: 1px solid rgba(255,255,255,.16) !important; color: #e2e8f0 !important;
  }
  `;
}

function 构建精简脚本(avatarDataUri) {
  return `(() => {
    const AV = ${JSON.stringify(avatarDataUri || "")};
    const sync = () => {
      const body = document.querySelector(".migrate-compact-app-body");
      if (body && !body.querySelector(".rb-cmp-hero")) {
        const h = document.createElement("div");
        h.className = "rb-cmp-hero";
        h.innerHTML =
          '<div class="rb-cmp-orb"><i></i>' + (AV ? '<img src="' + AV + '" alt="ruaxbonz">' : "") + '</div>' +
          '<div><div class="rb-cmp-t">Chuyển dữ liệu ruaxbonz</div><div class="rb-cmp-s">Apple Liquid Glass · An toàn &amp; Toàn vẹn</div></div>' +
          '<span class="rb-cmp-pill" data-cmp-st>Đang di chuyển</span>';
        body.prepend(h);
      }
      const pill = document.querySelector("[data-cmp-st]");
      if (pill) {
        const err = document.querySelector(".migrate-data-error-text");
        const pct = (document.querySelector(".percent-migrate")?.textContent || "").trim();
        const done = document.querySelector(".migrate-done-status-container") || pct === "100%";
        if (err) { pill.className = "rb-cmp-pill err"; pill.textContent = "Gặp lỗi"; }
        else if (done) { pill.className = "rb-cmp-pill done"; pill.textContent = "Hoàn tất 100%"; }
        else { pill.className = "rb-cmp-pill"; pill.textContent = pct ? ("Đang xử lý " + pct) : "Đang xử lý"; }
      }
    };
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setInterval(sync, 250);
    if (document.readyState !== "loading") sync();
    else document.addEventListener("DOMContentLoaded", sync);
  })();`;
}

function 修补精简页面(compactHtml, avatarDataUri) {
  const clean = String(compactHtml || "").replace(CLEAN, "");
  const block = `<style id="${STYLE_ID}">${构建精简样式()}</style>\n<script id="${MARKER_ID}">${构建精简脚本(avatarDataUri)}</script>`;
  if (clean.includes("</body>")) return clean.replace("</body>", block + "\n</body>");
  return clean + "\n" + block;
}

module.exports = { 修补精简页面 };
