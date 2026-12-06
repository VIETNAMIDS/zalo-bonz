module.exports = `    margin: 0 !important;
    white-space: nowrap !important;
  }
  #rb-qr-expired-badge {
    position: absolute;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 15;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 13px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
    color: #dc2626 !important;
    background: rgba(254, 226, 226, 0.94);
    border: 1px solid rgba(239, 68, 68, 0.45);
    box-shadow: 0 4px 14px rgba(220, 38, 38, 0.18);
    white-space: nowrap;
    pointer-events: none;
  }
  #rb-qr-expired-badge i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ef4444;
    box-shadow: 0 0 8px rgba(239, 68, 68, 0.8);
  }
  #rb-login-left .rb-left-head {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  #rb-login-left .rb-left-head img {
    width: 76px;
    height: 76px;
    border-radius: 50%;
    border: 1.5px solid rgba(220, 200, 255, 0.55);
    box-shadow: 0 12px 32px rgba(139, 92, 246, 0.5);
  }
  #rb-login-left .rb-brand-name {
    font-size: 28px;
    font-weight: 700;
    letter-spacing: 0.4px;
    background: linear-gradient(135deg, #ffffff 0%, #ddd6fe 55%, #7dd3fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  #rb-login-left .rb-brand-sub {
    font-size: 13px;
    color: rgba(203, 213, 225, 0.88);
    margin-top: 3px;
  }
  #rb-login-left .rb-brand-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  #rb-login-left .rb-brand-pill {
    font-size: 11px;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 999px;
    color: #e0f2fe;
    background: rgba(14, 165, 233, 0.15);
    border: 1px solid rgba(125, 211, 252, 0.36);
  }
  #rb-login-left .rb-steps-list {
    display: flex;
    flex-direction: column;
    gap: 11px;
    width: 100%;
    margin-top: 4px;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.13);
    font-size: 13px;
    line-height: 1.5;
    color: rgba(226, 232, 240, 0.94);
  }
  #rb-login-left .rb-step-row {
    display: flex;
    align-items: center;
    gap: 11px;
  }
  #rb-login-left .rb-step-num {
    flex: none;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 11.5px;
    font-weight: 700;
    color: #e0f2fe;
    background: rgba(139, 92, 246, 0.34);
    border: 1px solid rgba(196, 181, 253, 0.48);
  }
  html.rb-wide-qr .rb-hide-in-wide,
  html.rb-confirm-state .rb-hide-in-confirm {
    display: none !important;
  }

  html.rb-confirm-state body .login-page__content,
  html.rb-confirm-state body .mobile-login-page {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    height: 100vh !important;
    padding: 48px 32px 56px !important;
    box-sizing: border-box !important;
  }
  .rb-confirm-glass-card {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    text-align: center !important;
    gap: 14px !important;
    margin: 0 auto !important;
    width: min(400px, 88vw) !important;
    padding: 30px 30px 28px !important;
    border-radius: 28px !important;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.04) 100%) !important;
    backdrop-filter: blur(26px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(26px) saturate(180%) !important;
    border: 1px solid rgba(255, 255, 255, 0.22) !important;
    box-shadow: 0 26px 60px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.34) !important;
  }
  .rb-confirm-glass-card div:has(img),
  .rb-confirm-glass-card span:has(img) {
    overflow: visible !important;
    width: auto !important;
    height: auto !important;
    min-width: 0 !important;
    min-height: 0 !important;
    max-width: none !important;
    max-height: none !important;
    border-radius: 50% !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    padding: 0 !important;
    margin: 4px auto !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  .rb-confirm-glass-card img {
    width: 100px !important;
    height: 100px !important;
    object-fit: cover !important;
    display: block !important;
    border-radius: 50% !important;
    border: 2.5px solid rgba(52, 211, 153, 0.85) !important;
    box-shadow: 0 0 0 6px rgba(52, 211, 153, 0.14), 0 14px 32px rgba(0, 0, 0, 0.45) !important;
  }
  #rb-confirm-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    color: #bbf7d0;
    background: rgba(52, 211, 153, 0.14);
    border: 1px solid rgba(52, 211, 153, 0.38);
    margin-bottom: 2px;
  }
  #rb-confirm-pill i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #30d158;
    box-shadow: 0 0 10px #30d158;
    animation: rb-pulse 1.5s ease-in-out infinite;
  }

  html:not(.rb-pwd-state):not(.rb-confirm-state) body .login-qr__frame-qr {
    position: fixed !important;
    right: 76px !important;
    top: 50% !important;
    transform: translateY(-50%) !important;
    z-index: 2 !important;
    background: rgba(255, 255, 255, 0.98) !important;
    opacity: 1 !important;
    height: 348px !important;
    min-height: 348px !important;
    width: 320px !important;
    margin: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 12px !important;
    box-sizing: border-box !important;
    border-radius: 26px !important;
    border: 1px solid rgba(255, 255, 255, 0.9) !important;
    box-shadow:
      0 24px 52px rgba(0, 0, 0, 0.55),
      0 0 0 7px rgba(255, 255, 255, 0.07),
      0 0 32px rgba(139, 92, 246, 0.22) !important;
    padding: 20px !important;
    transition: box-shadow .22s ease !important;
  }
  html:not(.rb-pwd-state):not(.rb-confirm-state) body .login-qr__frame-qr:hover {
    box-shadow:
      0 28px 56px rgba(0, 0, 0, 0.6),
      0 0 0 7px rgba(255, 255, 255, 0.12),
      0 0 38px rgba(56, 189, 248, 0.30) !important;
  }
  html:not(.rb-pwd-state):not(.rb-confirm-state) body .login-qr__frame-qr .qr-image,
  html:not(.rb-pwd-state):not(.rb-confirm-state) body .login-qr__frame-qr img {
    width: 248px !important;
    height: 248px !important;
    opacity: 1 !important;
    mix-blend-mode: normal !important;
    border-radius: 12px !important;
  }
  html body .login-qr__frame-qr * {
    color: #334155 !important;
  }
  html body .login-qr__frame-qr a,
  html body .login-qr__frame-qr [class*="link"],
  html body .login-qr__frame-qr [class*="primary"] {
    color: #0a84ff !important;
    font-weight: 600 !important;
  }

  .rb-glass-steps {
    margin: 14px 24px 0 !important;
    padding: 12px 16px !important;
    border-radius: 16px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.14) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  }

  html.rb-pwd-state body .login-page__content,
  html.rb-pwd-state body .mobile-login-page {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    min-height: 100vh !important;
    padding: 68px 24px 68px !important;
    box-sizing: border-box !important;
  }
  .rb-pwd-glass-card {
    width: min(440px, 92vw) !important;
    margin: 22px auto 0 !important;
    padding: 24px 28px 22px !important;
    border-radius: 26px !important;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.04) 100%) !important;
    backdrop-filter: blur(24px) saturate(170%) !important;
    -webkit-backdrop-filter: blur(24px) saturate(170%) !important;
    border: 1px solid rgba(255, 255, 255, 0.22) !important;
    box-shadow: 0 26px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.34) !important;
    box-sizing: border-box !important;
  }

  html body input {
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    padding: 0 8px !important;
    color: #f8fafc !important;
  }
  html body input::placeholder {
    color: rgba(226, 232, 240, 0.56) !important;
  }
  html.rb-pwd-state body .line-form,
  html.rb-pwd-state body [class*="input-group"],
  html.rb-pwd-state body [class*="form-group"] {
    border-color: rgba(255, 255, 255, 0.22) !important;
  }
  html.rb-pwd-state body img[src*="captcha"],
  html.rb-pwd-state body [class*="captcha"] img {
    border-radius: 8px !important;
  }
  html.rb-pwd-state body a,
  html.rb-pwd-state body [class*="switch"],
  html.rb-pwd-state body [class*="qr-login"],
  html.rb-pwd-state body [class*="link"] {
    color: #7dd3fc !important;
  }
  html body button[class*="btn-primary"],
  html body .z--btn--fill--primary {
    background: linear-gradient(180deg, #148cff 0%, #0066eb 100%) !important;
    border-radius: 999px !important;
    border: 1px solid rgba(150, 215, 255, 0.45) !important;
    color: #ffffff !important;
    font-weight: 600 !important;
  }

  html body #login-splash-screen {
    flex-direction: column !important;
    gap: 14px !important;
  }
  html body #login-splash-screen img {
    width: 96px !important;
    height: 96px !important;
    border-radius: 50% !important;
    border: 1.5px solid rgba(220, 200, 255, 0.45) !important;
    box-shadow: 0 14px 36px rgba(139, 92, 246, 0.48), 0 0 0 6px rgba(255, 255, 255, 0.06) !important;
  }
`;
