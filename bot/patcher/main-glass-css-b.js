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
`;
