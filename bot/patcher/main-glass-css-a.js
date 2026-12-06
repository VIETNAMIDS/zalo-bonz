module.exports = `

  html body,
  html body.PC {
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif !important;
  }

  html body #main-tab {
    background: linear-gradient(180deg, rgba(17, 24, 46, 0.96) 0%, rgba(9, 13, 25, 0.98) 100%) !important;
    border-right: 1px solid rgba(255, 255, 255, 0.09) !important;
    box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.04) !important;
  }
  html body #main-tab .leftbar-tab,
  html body #main-tab .leftbar-tab.selected {
    background: transparent !important;
    box-shadow: none !important;
  }
  html body #main-tab .leftbar-tab:hover {
    background: rgba(255, 255, 255, 0.06) !important;
    border-radius: 12px !important;
  }
  html body #main-tab .u417-pl {
    border-radius: 13px !important;
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.34), rgba(14, 165, 233, 0.26)) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.30), 0 6px 16px rgba(14, 165, 233, 0.20) !important;
  }
  html body #main-tab .u417-tg {
    background: rgba(24, 34, 58, 0.94) !important;
    color: #e2e8f0 !important;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.22), 0 4px 12px rgba(0, 0, 0, 0.45) !important;
  }

  html body #sidebarNav,
  html body nav#sidebarNav {
    background: linear-gradient(180deg, rgba(13, 19, 34, 0.96) 0%, rgba(8, 12, 23, 0.98) 100%) !important;
    border-right: 1px solid rgba(255, 255, 255, 0.09) !important;
  }

  html body #contact-search {
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
  html body #contact-search .group-search,
  html body #contact-search [class*="search-input"] {
    background: rgba(255, 255, 255, 0.07) !important;
    border: 1px solid rgba(255, 255, 255, 0.13) !important;
    border-radius: 10px !important;
    transition: border-color .18s ease, background .18s ease, box-shadow .18s ease !important;
  }
  html body #contact-search .group-search:focus-within,
  html body #contact-search [class*="search-input"]:focus-within {
    background: rgba(255, 255, 255, 0.11) !important;
    border-color: rgba(125, 211, 252, 0.50) !important;
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.14) !important;
  }

  html body .msg-item {
    border-radius: 13px !important;
    margin: 2px 6px !important;
    width: calc(100% - 12px) !important;
    transition: background .15s ease !important;
  }
  html body .msg-item:hover {
    background: rgba(255, 255, 255, 0.07) !important;
  }
  html body .msg-item.selected {
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.22), rgba(14, 165, 233, 0.18)) !important;
    box-shadow: inset 0 0 0 1px rgba(167, 139, 250, 0.30) !important;
  }

  html body .zmenu-body,
  html body .zl-modal__dialog {
    background: rgba(15, 22, 38, 0.92) !important;
    backdrop-filter: blur(22px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(22px) saturate(180%) !important;
    border: 1px solid rgba(255, 255, 255, 0.18) !important;
    border-radius: 16px !important;
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
  }
  html body .zmenu-item {
    border-radius: 9px !important;
  }

  html body #header {
    background: rgba(13, 19, 35, 0.82) !important;
    backdrop-filter: blur(20px) saturate(170%) !important;
    -webkit-backdrop-filter: blur(20px) saturate(170%) !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09) !important;
  }

  html body #chatInput {
    margin: 6px 14px 12px !important;
    border-radius: 22px !important;
    background: linear-gradient(160deg, rgba(22, 31, 54, 0.86) 0%, rgba(11, 17, 32, 0.92) 100%) !important;
    backdrop-filter: blur(26px) saturate(185%) !important;
    -webkit-backdrop-filter: blur(26px) saturate(185%) !important;
    border: 1px solid rgba(255, 255, 255, 0.16) !important;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.24) !important;
    overflow: visible !important;
    transition: border-color .18s ease, box-shadow .18s ease !important;
  }
  html body #chatInput:focus-within {
    border-color: rgba(125, 211, 252, 0.44) !important;
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.10), 0 16px 40px rgba(0, 0, 0, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.28) !important;
  }
  html body #chatInput .chat-box-bar,
  html body #chatInput .chat-box-bar-v2 {
    background: transparent !important;
    border: 0 !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 22px 22px 0 0 !important;
    min-height: 38px !important;
    height: auto !important;
    padding: 5px 12px !important;
    margin: 0 !important;
  }
  html body #chatInput .chat-box-bar .z--btn--v2,
  html body #chatInput .chat-box-bar [class*="btn"],
  html body #chatInput .chat-box-bar .icon-only {
    border-radius: 9px !important;
    transition: background .15s ease !important;
  }
  html body #chatInput .chat-box-bar .z--btn--v2:hover,
  html body #chatInput .chat-box-bar .icon-only:hover {
    background: rgba(255, 255, 255, 0.11) !important;
  }
  html body #chatInput .u452-box,
  html body #chatInput .chat-input-container {
    margin: 0 !important;
    padding: 0 6px !important;
    min-height: 46px !important;
    border: 0 !important;
    border-radius: 0 0 22px 22px !important;
    background: transparent !important;
    box-shadow: none !important;
  }
  html body #chatInput .u452-box:focus-within {
    box-shadow: none !important;
  }
  html body #chatInput .u452-glow {
    display: none !important;
  }
  html body #chatInput .chat-box-input-content,
  html body #chatInput .chat-input__content {
    min-height: 46px !important;
    background: transparent !important;
  }
  html body #chatInput #richInput,
  html body #chatInput .rich-input {
    min-height: 44px !important;
    padding-top: 11px !important;
    padding-bottom: 11px !important;
    font-size: 14px !important;
    color: #f8fafc !important;
  }

  html body ::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
  html body ::-webkit-scrollbar-track { background: transparent !important; }
  html body ::-webkit-scrollbar-thumb {
    background: rgba(148, 163, 184, 0.24) !important;
    border-radius: 999px !important;
  }
  html body ::-webkit-scrollbar-thumb:hover {
    background: rgba(148, 163, 184, 0.44) !important;
  }

  html body .chat-onboard {
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background:
      radial-gradient(circle at 22% 18%, rgba(139, 92, 246, 0.26), transparent 45%),
      radial-gradient(circle at 82% 82%, rgba(14, 165, 233, 0.22), transparent 48%),
      radial-gradient(circle at 52% 48%, rgba(56, 189, 248, 0.07), transparent 62%),
      linear-gradient(160deg, #0c1324 0%, #070b14 100%) !important;
    overflow: hidden !important;
  }
  html body #ruaxbonz-hello {
    width: min(490px, 88%) !important;
    padding: 36px 34px 30px !important;
    border-radius: 30px !important;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0.03) 100%) !important;
    backdrop-filter: blur(28px) saturate(185%) !important;
    -webkit-backdrop-filter: blur(28px) saturate(185%) !important;
    border: 1px solid rgba(255, 255, 255, 0.20) !important;
    box-shadow: 0 30px 70px rgba(0, 0, 0, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.34) !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    text-align: center !important;
    gap: 14px !important;
    font-size: 14px !important;
    font-weight: 400 !important;
    letter-spacing: 0 !important;
    color: #f8fafc !important;
    box-sizing: border-box !important;
  }
  #ruaxbonz-hello .rb-w-orb {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    padding: 3px;
    background: linear-gradient(135deg, rgba(167, 139, 250, 0.8), rgba(56, 189, 248, 0.8));
    box-shadow: 0 0 0 8px rgba(139, 92, 246, 0.14), 0 16px 38px rgba(139, 92, 246, 0.42);
  }
  #ruaxbonz-hello .rb-w-orb img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    display: block;
    object-fit: cover;
  }
  #ruaxbonz-hello .rb-w-brand {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 0.4px;
    line-height: 1.15;
    background: linear-gradient(135deg, #ffffff 0%, #ddd6fe 52%, #7dd3fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  #ruaxbonz-hello .rb-w-sub {
    font-size: 12.5px;
    font-weight: 500;
    color: rgba(203, 213, 225, 0.84);`;
