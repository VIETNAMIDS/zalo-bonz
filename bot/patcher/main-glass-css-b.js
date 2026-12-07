module.exports = `    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  #ruaxbonz-hello .rb-w-greet {
    font-size: 16px;
    font-weight: 600;
    color: #f1f5f9;
    margin-top: 2px;
  }
  #ruaxbonz-hello .rb-w-clock {
    font-size: 12.5px;
    color: rgba(148, 163, 184, 0.92);
    margin-top: -8px;
  }
  #ruaxbonz-hello .rb-w-badges {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 2px;
  }
  #ruaxbonz-hello .rb-w-badges span {
    font-size: 11.5px;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 999px;
    color: #e0f2fe;
    background: rgba(14, 165, 233, 0.14);
    border: 1px solid rgba(125, 211, 252, 0.34);
  }
  #ruaxbonz-hello .rb-w-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    width: 100%;
    margin-top: 6px;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }
  #ruaxbonz-hello .rb-w-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.09);
    border: 1px solid rgba(255, 255, 255, 0.20);
    cursor: pointer;
    transition: background .16s ease, border-color .16s ease, transform .16s ease;
  }
  #ruaxbonz-hello .rb-w-btn:hover {
    background: rgba(255, 255, 255, 0.17);
    border-color: rgba(255, 255, 255, 0.34);
    transform: translateY(-1px);
  }
  #ruaxbonz-hello .rb-w-btn-primary {
    background: linear-gradient(180deg, #148cff 0%, #0066eb 100%);
    border-color: rgba(150, 215, 255, 0.50);
    box-shadow: 0 8px 20px rgba(0, 102, 235, 0.34);
  }
  #ruaxbonz-hello .rb-w-btn-primary:hover {
    background: linear-gradient(180deg, #2b98ff 0%, #0a74ff 100%);
  }
  #ruaxbonz-hello .rb-w-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #94a3b8;
  }
  #ruaxbonz-hello .rb-w-btn[data-on="1"] .rb-w-dot {
    background: #30d158;
    box-shadow: 0 0 10px #30d158;
  }
  #ruaxbonz-hello .rb-w-hint {
    font-size: 12px;
    color: rgba(148, 163, 184, 0.85);
    margin-top: 2px;
  }

  html body .zl-modal__dialog:has(.pi-info-layout) {
    width: min(820px, 92vw) !important;
    max-width: 820px !important;
  }
  html body .zl-modal__dialog:has(.pi-info-layout) .zl-modal__dialog-body,
  html body .zl-modal__dialog:has(.pi-info-layout) .zl-modal__dialog__body,
  html body .zl-modal__dialog:has(.pi-page-stack) .zl-modal__dialog-body,
  html body .zl-modal__dialog:has(.pi-page-stack) .zl-modal__dialog__body,
  html body .zl-modal__dialog:has(.pi-edit-profile) .zl-modal__dialog-body,
  html body .zl-modal__dialog:has(.pi-edit-profile) .zl-modal__dialog__body,
  html body .zl-modal__dialog:has(.pi-page-stack) .pi-page-stack,
  html body .zl-modal__dialog:has(.pi-page-stack) .pi-page-stack__page {
    overflow-y: auto !important;
    overflow-x: hidden !important;
    max-height: 78vh !important;
    height: auto !important;
  }
  html body .pi-info-layout {
    display: flex !important;
    flex-direction: column !important;
    gap: 12px !important;
    padding: 16px 20px 22px !important;
    width: 100% !important;
    box-sizing: border-box !important;
    overflow: visible !important;
    background: transparent !important;
  }
  html body .pi-info-layout .pi-info-cover {
    width: 100% !important;
    height: 132px !important;
    border-radius: 18px !important;
    overflow: hidden !important;
    flex: none !important;
    border: 1px solid rgba(255, 255, 255, 0.14) !important;
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35) !important;
  }
  html body .pi-info-layout .pi-info-cover img {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important;
    display: block !important;
  }
  html body .pi-info-layout .pi-info-layout__primary-info-container {
    width: 100% !important;
    margin: 0 !important;
    padding: 12px 18px !important;
    border-radius: 18px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.14) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18) !important;
    position: relative !important;
    z-index: 2 !important;
    overflow: visible !important;
    box-sizing: border-box !important;
  }
  html body .pi-info-layout .pi-info-layout__mini-info-container {
    margin-top: 0 !important;
    align-items: center !important;
  }
  html body .pi-info-layout .pi-info-layout__extra-info-container {
    display: grid !important;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)) !important;
    gap: 14px !important;
    align-items: stretch !important;
    width: 100% !important;
  }
  html body .pi-info-layout .pi-info-layout__extra-info-container > * {
    margin: 0 !important;
    display: flex !important;
    flex-direction: column !important;
  }
  html body .pi-info-layout .pi-info-section {
    flex: 1 !important;
    background: rgba(255, 255, 255, 0.05) !important;
    border: 1px solid rgba(255, 255, 255, 0.12) !important;
    border-radius: 18px !important;
    padding: 14px 18px !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  }

  html body .zl-modal__dialog:has(.pi-edit-profile) {
    width: min(560px, 90vw) !important;
    max-width: 560px !important;
    min-width: min(460px, 88vw) !important;
  }
  html body .pi-edit-profile,
  html body .pi-edit-profile_business,
  html body .pi-edit-profile_general {
    display: flex !important;
    flex-direction: column !important;
    gap: 16px !important;
    padding: 18px 24px 24px !important;
    margin-top: 0 !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }
  html body .pi-edit-profile > div {
    width: 100% !important;
    box-sizing: border-box !important;
  }
  html body .pi-edit-profile .z-input,
  html body .pi-edit-profile .zl-dropdown-btn,
  html body .pi-edit-profile [class*="input-wrapper"],
  html body .pi-edit-profile textarea {
    border-radius: 12px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.16) !important;
    box-shadow: none !important;
  }
  html body .pi-edit-profile .z-input input,
  html body .pi-edit-profile [class*="input-wrapper"] input {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
  }
  html body .zl-modal__dialog:has(.pi-edit-profile) .zl-modal__footer {
    background: transparent !important;
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    padding: 14px 24px !important;
    gap: 10px !important;
  }
  html body .zl-modal__dialog:has(.pi-edit-profile) .zl-modal__footer button,
  html body .zl-modal__dialog:has(.pi-edit-profile) .zl-modal__footer .z--btn--v2 {
    border-radius: 999px !important;
    padding-left: 20px !important;
    padding-right: 20px !important;
  }

  html.rb-low-power body #ruaxbonz-hello,
  html.rb-low-power body #header,
  html.rb-low-power body #chatInput,
  html.rb-low-power body .zmenu-body,
  html.rb-low-power body .zl-modal__dialog,
  html.rb-low-power body .pi-info-section__cta button,
  html.rb-low-power body .pi-info-section__cta .z--btn--fill--tertiary,
  html.rb-low-power body .au-avatar-home > .z--btn--v2,
  html.rb-low-power body .u459-i,
  html.rb-low-power body .rb-local-chat-pane header,
  html.rb-low-power body .rb-local-chat-pane form {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }

  @keyframes rb-lk-spin { to { transform: rotate(360deg); } }
  @keyframes rb-lk-spin-r { to { transform: rotate(-360deg); } }
  @keyframes rb-lk-shake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-6px); } 40%,80% { transform: translateX(6px); } }
  html body .app-lock {
    position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important;
    z-index: 2147483000 !important; display: flex !important; align-items: center !important; justify-content: center !important;
    background: radial-gradient(circle at 20% 18%, rgba(139,92,246,.32), transparent 46%),
      radial-gradient(circle at 82% 82%, rgba(14,165,233,.28), transparent 48%),
      linear-gradient(160deg, #0b1120 0%, #060913 100%) !important;
    backdrop-filter: blur(28px) saturate(160%) !important; -webkit-backdrop-filter: blur(28px) saturate(160%) !important;
  }
  html body .app-lock .app-lock__container {
    width: min(410px, 90vw) !important; height: auto !important; min-height: 0 !important; margin: 0 !important;
    padding: 32px 28px 24px !important; border-radius: 28px !important; box-sizing: border-box !important;
    background: linear-gradient(155deg, rgba(255,255,255,.11) 0%, rgba(255,255,255,.03) 100%) !important;
    backdrop-filter: blur(30px) saturate(185%) !important; -webkit-backdrop-filter: blur(30px) saturate(185%) !important;
    border: 1px solid rgba(255,255,255,.22) !important;
    box-shadow: 0 32px 72px rgba(0,0,0,.62), inset 0 1px 0 rgba(255,255,255,.32) !important;
    display: flex !important; flex-direction: column !important; align-items: center !important; gap: 14px !important;
  }
  html body .app-lock .app-lock__logo {
    margin: 0 !important; flex-grow: 0 !important; width: 100% !important;
    display: flex !important; flex-direction: column !important; align-items: center !important; gap: 10px !important;
  }
  html body .app-lock .app-lock__logo > img { display: none !important; }
  html body .app-lock .rb-lk-orb { position: relative; width: 96px; height: 96px; display: grid; place-items: center; }
  html body .app-lock .rb-lk-r1 {
    position: absolute; inset: 0; border-radius: 50%;
    border: 2.5px solid rgba(255,255,255,.08); border-top-color: #a78bfa; border-right-color: #38bdf8;
    animation: rb-lk-spin 1.4s linear infinite; box-shadow: 0 0 22px rgba(56,189,248,.36);
  }
  html body .app-lock .rb-lk-r2 {
    position: absolute; inset: 7px; border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,.06); border-bottom-color: #e879f9; border-left-color: #7dd3fc;
    animation: rb-lk-spin-r 2.2s linear infinite;
  }
  html body .app-lock .rb-lk-orb img {
    width: 68px; height: 68px; border-radius: 50%; object-fit: cover; position: relative; z-index: 2;
    border: 1.5px solid rgba(220,200,255,.55); animation: rb-lk-spin 8s linear infinite;
    box-shadow: 0 8px 24px rgba(0,0,0,.45);
  }
  html body .app-lock .rb-lk-brand {
    font-size: 20px; font-weight: 800; letter-spacing: .5px;
    background: linear-gradient(135deg, #fff 0%, #ddd6fe 52%, #7dd3fc 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  html body .app-lock .rb-lk-tag {
    font-size: 11px; font-weight: 600; color: #bae6fd; padding: 3px 11px; border-radius: 999px;
    background: rgba(14,165,233,.14); border: 1px solid rgba(125,211,252,.28); margin-top: -4px;
  }
  html body .app-lock .app-lock__main { width: 100% !important; gap: 6px !important; flex-grow: 0 !important; }
  html body .app-lock .app-lock__main .username { color: #f8fafc !important; font-weight: 600 !important; padding: 6px 0 8px !important; font-size: 15px !important; }
  html body .app-lock .app-lock__main__input {
    display: flex !important; align-items: stretch !important; width: 100% !important; max-width: 312px !important;
    padding: 0 !important; border-radius: 14px !important; overflow: hidden !important;
    background: rgba(10,15,28,.72) !important; border: 1px solid rgba(148,163,184,.28) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.06) !important;
  }
  html body .app-lock .app-lock__main__input.rb-lk-shake { animation: rb-lk-shake .36s ease; border-color: rgba(248,113,113,.65) !important; }
  html body .app-lock .app-lock__main__input input#passcode {
    flex: 1 !important; width: auto !important; min-width: 0 !important; border: 0 !important; background: transparent !important;
    color: #f8fafc !important; font-size: 14px !important; padding: 11px 14px !important; letter-spacing: 2px;
  }
  html body .app-lock .app-lock__main__input input#passcode::placeholder { letter-spacing: normal; color: rgba(148,163,184,.72) !important; }
  html body .app-lock .app-lock__main__input a {
    display: inline-flex !important; align-items: center !important; justify-content: center !important;
    border-radius: 0 !important; padding: 0 18px !important; font-weight: 700 !important;
    background: linear-gradient(180deg, #1a8cff 0%, #0066eb 100%) !important; color: #fff !important;
  }
  html body .app-lock .app-lock__main__input input.disableBtn,
  html body .app-lock .app-lock__main__input a.disableBtn { opacity: .45 !important; pointer-events: none !important; }
  html body .app-lock .app-lock__main__alert,
  html body .app-lock .rb-lk-alert {
    font-size: 12px !important; color: #fca5a5 !important; text-align: center !important;
    min-height: 18px !important; margin-top: 6px !important; visibility: visible !important; line-height: 1.45 !important;
  }
  html body .app-lock .app-lock__logout { padding: 4px 0 0 !important; }
  html body .app-lock .app-lock__logout a {
    color: #93c5fd !important; text-decoration: none !important; font-size: 12.5px !important; font-weight: 600 !important;
    padding: 6px 14px; border-radius: 999px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
  }

  html body .disk-overview-container {
    width: auto !important; margin: 4px 16px 14px !important; padding: 18px 20px !important; border-radius: 22px !important;
    background: linear-gradient(155deg, rgba(255,255,255,.09) 0%, rgba(56,189,248,.04) 55%, rgba(255,255,255,.02) 100%) !important;
    backdrop-filter: blur(24px) saturate(165%) !important; -webkit-backdrop-filter: blur(24px) saturate(165%) !important;
    border: 1px solid rgba(255,255,255,.16) !important;
    box-shadow: 0 20px 44px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.22) !important;
  }
  html body .rb-rm-hero {
    display: flex; align-items: center; gap: 12px; padding-bottom: 14px; margin-bottom: 14px;
    border-bottom: 1px solid rgba(255,255,255,.10);
  }
  html body .rb-rm-orb {
    position: relative; width: 46px; height: 46px; display: grid; place-items: center; flex-shrink: 0;
  }
  html body .rb-rm-orb i {
    position: absolute; inset: 0; border-radius: 50%;
    border: 2px solid rgba(255,255,255,.08); border-top-color: #38bdf8; border-right-color: #a78bfa;
    animation: rb-lk-spin 2.2s linear infinite; box-shadow: 0 0 14px rgba(56,189,248,.35);
  }
  html body .rb-rm-orb img {
    width: 34px; height: 34px; border-radius: 50%; object-fit: cover; position: relative; z-index: 2;
    border: 1px solid rgba(220,200,255,.55);
  }
  html body .rb-rm-htitle {
    font-size: 14.5px; font-weight: 800; letter-spacing: .2px;
    background: linear-gradient(135deg, #fff 0%, #bae6fd 60%, #ddd6fe 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  html body .rb-rm-hsub { font-size: 11px; color: rgba(148,163,184,.9); margin-top: 2px; }
  html body .rb-rm-pill {
    margin-left: auto; font-size: 10.5px; font-weight: 700; color: #bae6fd; padding: 4px 10px;
    border-radius: 999px; background: rgba(14,165,233,.15); border: 1px solid rgba(125,211,252,.32); white-space: nowrap;
  }
  html body .disk-overview-container .zalo-usage-amount__amount {
    font-size: 32px !important; font-weight: 800 !important; letter-spacing: -.4px; margin-bottom: 14px !important;
    background: linear-gradient(135deg, #60a5fa 0%, #38bdf8 55%, #a78bfa 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  html body .disk-overview-container .storage-drive-location-section-container {
    width: 100% !important; padding: 10px 13px; border-radius: 14px; box-sizing: border-box;
    background: rgba(8,12,24,.48); border: 1px solid rgba(255,255,255,.09); margin-bottom: 12px !important;
  }
  html body .disk-overview-container .migrate-drive-button {
    border-radius: 999px !important; padding: 4px 14px !important; font-weight: 600 !important;
    background: rgba(56,189,248,.16) !important; border: 1px solid rgba(125,211,252,.35) !important; color: #e0f2fe !important;
  }
  html body .disk-overview-container .migrate-drive-button:hover {
    background: rgba(56,189,248,.28) !important; transform: translateY(-1px);
  }
  html body .disk-overview-container .disk-usage-chart {
    width: 100% !important; height: 11px !important; border-radius: 999px !important;
    background: rgba(148,163,184,.20) !important; box-shadow: inset 0 1px 2px rgba(0,0,0,.45); margin: 6px 0 8px !important;
  }
  html body .disk-overview-container .disk-usage-chart > .zalo-usage {
    background: linear-gradient(90deg, #2563eb, #38bdf8) !important; box-shadow: 0 0 10px rgba(56,189,248,.5);
  }
  html body .disk-overview-container .disk-usage-chart > .another-app-usage {
    background: linear-gradient(90deg, #06b6d4, #67e8f9) !important;
  }
  html body .setting-section-content:has(.resource-group-wrapper) {
    background: transparent !important; border: 0 !important; box-shadow: none !important;
  }
  html body .resource-group-wrapper {
    border-radius: 16px !important; padding: 14px 16px !important;
    background: rgba(255,255,255,.06) !important; border: 1px solid rgba(255,255,255,.12) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.14) !important; transition: background .16s ease, border-color .16s ease, transform .16s ease;
  }
  html body .resource-group-wrapper:hover {
    background: rgba(255,255,255,.10) !important; border-color: rgba(125,211,252,.30) !important;
  }
  html body .chat-data-conv-item {
    border-radius: 14px !important; margin: 4px 8px !important; padding: 4px 10px !important;
    background: rgba(255,255,255,.045) !important; border: 1px solid rgba(255,255,255,.08) !important;
  }
  html body .chat-data-conv-item:hover {
    background: rgba(56,189,248,.10) !important; border-color: rgba(125,211,252,.28) !important;
  }
  html body .move-storage-modal-content-wrapper {
    padding: 16px !important; border-radius: 16px !important;
    background: rgba(10,15,28,.55) !important; border: 1px solid rgba(255,255,255,.10) !important;
  }
  html body [class*="-banner"].sync-db-banner, html body .sync-db-banner {
    background: linear-gradient(155deg, rgba(15,23,42,.86), rgba(30,41,59,.78)) !important;
    border-bottom: 1px solid rgba(125,211,252,.22) !important; backdrop-filter: blur(18px);
  }
`;
