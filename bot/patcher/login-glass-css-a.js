module.exports = `
  html, body {
    background: #070b14 !important;
    overflow: hidden !important;
    color: #f1f5f9 !important;
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif !important;
  }
  html:root, html body, html body.PC, html body.web {
    --layer-background: transparent !important;
    --layer-background-subtle: rgba(255, 255, 255, 0.06) !important;
    --layer-background-hover: rgba(255, 255, 255, 0.14) !important;
    --layer-background-selected: rgba(139, 92, 246, 0.24) !important;
    --button-tertiary-neutral-hover: rgba(255, 255, 255, 0.14) !important;
    --button-tertiary-neutral-focus-bg: rgba(255, 255, 255, 0.16) !important;
    --text-primary: #f8fafc !important;
    --text-secondary: #cbd5e1 !important;
    --border-primary: rgba(255, 255, 255, 0.16) !important;
  }

  html body [class*="popover"] {
    z-index: 120 !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
  }
  html body .zmenu-body {
    z-index: 120 !important;
    padding: 6px !important;
    background: rgba(15, 22, 38, 0.92) !important;
    backdrop-filter: blur(22px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(22px) saturate(180%) !important;
    border: 1px solid rgba(255, 255, 255, 0.22) !important;
    border-radius: 14px !important;
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.24) !important;
  }
  html body .zmenu-item {
    border-radius: 9px !important;
  }
  html body .zmenu-item:hover {
    background: rgba(255, 255, 255, 0.14) !important;
    color: #ffffff !important;
  }
  html body [class*="menu-btn"]:hover,
  html body [class*="menu-btn"].active,
  html body [class*="hamburger"]:hover,
  html body [class*="hamburger"].active {
    background: rgba(255, 255, 255, 0.16) !important;
  }
  html body #app {
    background:
      radial-gradient(circle at 18% 12%, rgba(139, 92, 246, 0.34), transparent 44%),
      radial-gradient(circle at 86% 88%, rgba(14, 165, 233, 0.28), transparent 48%),
      radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.08), transparent 60%),
      linear-gradient(160deg, #0d1426 0%, #070b14 100%) !important;
    border: 1px solid rgba(255, 255, 255, 0.16) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26) !important;
    color: #f8fafc !important;
    min-height: 100vh !important;
    position: relative !important;
  }
  html body #login-splash-screen {
    background:
      radial-gradient(circle at 18% 12%, rgba(139, 92, 246, 0.36), transparent 44%),
      radial-gradient(circle at 86% 88%, rgba(14, 165, 233, 0.30), transparent 48%),
      linear-gradient(160deg, #0d1426 0%, #070b14 100%) !important;
    border: 1px solid rgba(255, 255, 255, 0.16) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26) !important;
    position: fixed !important;
    inset: 0 !important;
    z-index: 9999 !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 16px !important;
  }
  @keyframes rb-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes rb-spin-rev {
    to { transform: rotate(-360deg); }
  }
  @keyframes rb-pulse {
    0%, 100% { transform: scale(0.95); opacity: 0.55; }
    50% { transform: scale(1.12); opacity: 0.95; }
  }
  @keyframes rb-sweep {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(260%); }
  }
  @keyframes rb-float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-5px); }
  }
  .rb-splash-orb {
    position: relative;
    width: 136px;
    height: 136px;
    display: grid;
    place-items: center;
    animation: rb-float 2.8s ease-in-out infinite;
  }
  .rb-splash-aura {
    position: absolute;
    inset: -14px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(139, 92, 246, 0.42), rgba(14, 165, 233, 0.22) 52%, transparent 72%);
    animation: rb-pulse 2.2s ease-in-out infinite;
  }
  .rb-splash-ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2.5px solid rgba(255, 255, 255, 0.08);
    border-top-color: #a78bfa;
    border-right-color: #38bdf8;
    animation: rb-spin 1.05s cubic-bezier(.4,.1,.2,.9) infinite;
    box-shadow: 0 0 28px rgba(139, 92, 246, 0.45);
  }
  .rb-splash-ring-2 {
    position: absolute;
    inset: 8px;
    border-radius: 50%;
    border: 1.5px solid rgba(255, 255, 255, 0.06);
    border-bottom-color: #e879f9;
    border-left-color: #7dd3fc;
    animation: rb-spin-rev 1.8s linear infinite;
  }
  html body #login-splash-screen img {
    width: 96px !important;
    height: 96px !important;
    border-radius: 50% !important;
    position: relative !important;
    z-index: 2 !important;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55) !important;
  }
  .rb-splash-bar {
    width: 220px;
    height: 5px;
    border-radius: 999px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.10);
    border: 1px solid rgba(255, 255, 255, 0.14);
    margin-top: 2px;
  }
  .rb-splash-bar > i {
    display: block;
    width: 45%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent, #a78bfa 35%, #38bdf8 75%, transparent);
    animation: rb-sweep 1.25s ease-in-out infinite;
  }
  .rb-splash-tags {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }
  .rb-splash-tags span {
    font: 500 11px/1 system-ui, sans-serif;
    padding: 5px 11px;
    border-radius: 999px;
    color: rgba(224, 242, 254, 0.9);
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.15);
  }
  #rb-login-sheen {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    background: radial-gradient(360px circle at var(--rb-mx, 30%) var(--rb-my, 18%), rgba(255, 255, 255, 0.09), transparent 65%);
  }
  html body .login-page,
  html body .login-page__content,
  html body .mobile-login-page,
  html body .login-qr {
    background: transparent !important;
    color: #f8fafc !important;
    position: relative !important;
    z-index: 1 !important;
  }

  html body i,
  html body svg,
  html body [class*="title-bar"] *,
  html body [class*="window"] button,
  html body .fa {
    color: rgba(240, 246, 255, 0.92) !important;
  }

  #rb-login-left {
    position: fixed !important;
    left: 76px !important;
    top: 50% !important;
    transform: translateY(-50%) !important;
    width: 420px !important;
    height: 348px !important;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 16px;
    padding: 30px;
    border-radius: 26px;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.04) 100%);
    backdrop-filter: blur(24px) saturate(170%);
    -webkit-backdrop-filter: blur(24px) saturate(170%);
    border: 1px solid rgba(255, 255, 255, 0.24);
    box-shadow:
      0 26px 60px rgba(0, 0, 0, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.36),
      inset 0 -1px 0 rgba(255, 255, 255, 0.06);
    box-sizing: border-box;
    user-select: none;
  }
  #rb-mac-topbar {
    position: fixed;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 50;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 18px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    color: rgba(245, 250, 255, 0.96);
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 100%);
    backdrop-filter: blur(22px) saturate(180%);
    -webkit-backdrop-filter: blur(22px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.28);
    box-shadow:
      0 10px 28px rgba(0, 0, 0, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.44),
      inset 0 -1px 0 rgba(255, 255, 255, 0.08);
    pointer-events: none;
    user-select: none;
  }
  #rb-mac-topbar::before {
    content: "";
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #38bdf8;
    box-shadow: 0 0 10px #38bdf8;
  }
  #rb-mac-dock {
    position: fixed;
    bottom: 18px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 50;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 22px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 500;
    color: rgba(235, 244, 255, 0.92);
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%);
    backdrop-filter: blur(24px) saturate(190%);
    -webkit-backdrop-filter: blur(24px) saturate(190%);
    border: 1px solid rgba(255, 255, 255, 0.28);
    box-shadow:
      0 14px 36px rgba(0, 0, 0, 0.42),
      inset 0 1px 0 rgba(255, 255, 255, 0.45),
      inset 0 -1px 0 rgba(255, 255, 255, 0.08);
    pointer-events: none;
    user-select: none;
  }
  #rb-mac-dock .rb-dock-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #30d158;
    box-shadow: 0 0 10px #30d158;
  }
  #rb-mac-dock .rb-dock-brand {
    font-weight: 700;
    background: linear-gradient(135deg, #ffffff 0%, #ddd6fe 50%, #7dd3fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  #rb-mac-dock .rb-dock-sep {
    opacity: 0.38;
  }
  .rb-glass-qr-heading {
    position: fixed !important;
    top: 84px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    z-index: 20 !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 8px 24px !important;
    border-radius: 999px !important;
    font-size: 14px !important;
    font-weight: 600 !important;
    color: #f8fafc !important;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.05) 100%) !important;
    backdrop-filter: blur(20px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
    border: 1px solid rgba(255, 255, 255, 0.24) !important;
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.38) !important;`;
