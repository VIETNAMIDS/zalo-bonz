#!/usr/bin/env node
"use strict";

/*
 * ruaxbonz Turbo Patcher
 * ------------------------------------------------------------------
 * Một file .exe độc lập: tự tìm Zalo (app.asar), nhúng code tối ưu
 * (local-performance.js + local-chat.js + local-chat.css) vào
 * pc-dist/index.html bên trong ASAR, có backup + kiểm tra.
 *
 * Dùng:
 *   ruaxbonz-turbo.exe                 -> tự dò Zalo & vá
 *   ruaxbonz-turbo.exe <path>          -> trỏ tới thư mục Zalo / app.asar
 *   ruaxbonz-turbo.exe --info          -> xem chi tiết máy & phiên bản Zalo
 *   ruaxbonz-turbo.exe --info --json   -> xuất thông tin dạng JSON
 *   ruaxbonz-turbo.exe --restore       -> khôi phục từ backup
 *   ruaxbonz-turbo.exe --check         -> chỉ kiểm tra, không ghi
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const STYLE_ID = "rb-local-chat-style";
const SCRIPT_ID = "rb-local-chat";
const MARKER = '<script id="rb-local-chat">';
const BACKUP_SUFFIX = ".before-local-bot";
const CLEAN = /\n<style id="rb-local-chat-style">[\s\S]*?<\/style>\n<script id="rb-local-chat">[\s\S]*?<\/script>\n/;

/* ------------------------------------------------------------------ */
/* Tài nguyên nhúng (SEA asset) hoặc đọc từ đĩa khi chạy dev.          */
/* ------------------------------------------------------------------ */
function loadAsset(name) {
  try {
    const sea = require("node:sea");
    if (sea.isSea()) return Buffer.from(sea.getAsset(name)).toString("utf8");
  } catch {}
  const candidates = [path.join(__dirname, name), path.join(__dirname, "..", name)];
  for (const file of candidates) if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  throw new Error("Missing embedded asset: " + name);
}

function assets() {
  const performance = loadAsset("local-performance.js");
  const chat = loadAsset("local-chat.js");
  return {
    css: loadAsset("local-chat.css"),
    js: performance + "\n" + chat,
  };
}

/* ------------------------------------------------------------------ */
/* ASAR low-level                                                      */
/* ------------------------------------------------------------------ */
const digest = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

function readEntry(buffer, dataStart, entry) {
  const start = dataStart + Number(entry.offset);
  const content = buffer.subarray(start, start + entry.size);
  if (content.length !== entry.size) throw new Error("ASAR entry truncated");
  if (entry.integrity && typeof entry.integrity.hash === "string" && entry.integrity.hash !== digest(content)) {
    throw new Error("ASAR entry integrity mismatch");
  }
  return content;
}

function readArchive(buffer) {
  if (buffer.length < 16 || buffer.readUInt32LE(0) !== 4) throw new Error("Not an ASAR archive");
  const headerSize = buffer.readUInt32LE(4);
  const jsonSize = buffer.readUInt32LE(12);
  const dataStart = 8 + headerSize;
  if (16 + jsonSize > dataStart || dataStart > buffer.length) throw new Error("ASAR header invalid");
  let tree;
  try {
    tree = JSON.parse(buffer.toString("utf8", 16, 16 + jsonSize));
  } catch {
    throw new Error("ASAR header JSON invalid");
  }
  const dist = tree.files && tree.files["pc-dist"];
  const entry = dist && dist.files && dist.files["index.html"];
  if (!entry) throw new Error("pc-dist/index.html not found");
  const html = readEntry(buffer, dataStart, entry);
  const mainEntry = tree.files && tree.files["main-dist"] && tree.files["main-dist"].files && tree.files["main-dist"].files["main.js"];
  const mainJs = mainEntry ? readEntry(buffer, dataStart, mainEntry) : null;
  const preloadEntry = tree.files && tree.files["main-dist"] && tree.files["main-dist"].files && tree.files["main-dist"].files["preload-render.js"];
  const preloadJs = preloadEntry ? readEntry(buffer, dataStart, preloadEntry) : null;
  const bootEntry = tree.files && tree.files["bootstrap.js"];
  const bootJs = bootEntry ? readEntry(buffer, dataStart, bootEntry) : null;
  const favEntry = dist && dist.files && dist.files["favicon.ico"];
  const favIco = favEntry ? readEntry(buffer, dataStart, favEntry) : null;
  const loginEntry = dist && dist.files && dist.files["login.html"];
  const loginHtml = loginEntry ? readEntry(buffer, dataStart, loginEntry) : null;
  return { tree, entry, html, mainEntry, mainJs, preloadEntry, preloadJs, bootEntry, bootJs, favEntry, favIco, loginEntry, loginHtml, dataStart };
}

function makeHeader(tree) {
  const json = Buffer.from(JSON.stringify(tree));
  const padded = Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(16 + padded);
  header.writeUInt32LE(4, 0);
  header.writeUInt32LE(8 + padded, 4);
  header.writeUInt32LE(4 + padded, 8);
  header.writeUInt32LE(json.length, 12);
  json.copy(header, 16);
  return header;
}

/* ------------------------------------------------------------------ */
/* Ghép html                                                           */
/* ------------------------------------------------------------------ */
function busyTimeout(html) {
  // Bản build ruaxbonz có sẵn rb-perf-scheduler; stock Zalo có thể không có -> bỏ qua.
  let out = html.replace(
    /setTimeout\(function \(\) \{[\s\S]{0,220}runAll[\s\S]{0,120}\}, (?:document\.documentElement\.classList\.contains\("rb-low-power"\) \? \d+ : 180|180)\);/,
    'setTimeout(function () { var lp = document.documentElement.classList.contains("rb-low-power"); if (lp && document.hidden) { scheduled = false; return; } if (lp && typeof requestIdleCallback === "function") requestIdleCallback(runAll, { timeout: 1000 }); else requestAnimationFrame(runAll); }, document.documentElement.classList.contains("rb-low-power") ? 2500 : 180);',
  );
  // Gỡ MutationObserver trùng lặp không throttle trong ruaxbonz-theme-script
  // (tryInjectSettings đã có sẵn trong window.__rbTasks).
  out = out.replace(
    '    obs.observe(document.body, { childList: true, subtree: true });\n    tryInjectSettings();',
    '    tryInjectSettings();',
  );
  return out;
}

function patchIsland(html) {
  const islandPattern = /(<script id="u459-script">)([\s\S]*?)(<\/script>)/;
  if (!islandPattern.test(html)) return html; // build khác -> bỏ qua, vẫn vá được phần tối ưu
  return html.replace(islandPattern, (whole, start, script, end) => {
    if (script.includes("rb-island-incoming")) return whole;
    const latest = /  function readZaloLatest\(\) \{[\s\S]*?(?=  function paintTexts)/;
    const open = /        var first = document\.querySelector\("\.conv-item"\);\s*if \(first\) first\.click\(\);/;
    if (!latest.test(script) || !open.test(script)) return whole;
    script = script.replace(latest,
      '  function readZaloLatest() {\n    return window.__rbIslandIncoming || { unread: "", sender: "ruaxbonz", preview: "Chưa có tin mới", avatar: "" };\n  }\n\n');
    script = script.replace(open, "        window.__rbIslandIncoming?.open();");
    script = script.replace("    var info = readZaloLatest();",
      "    var info = readZaloLatest();\n    root.querySelector('[data-a=\"openchat\"]').disabled = !info.open;");
    script = script.replace("    window.__rbTasks.push(paintTexts);",
      "    window.__rbTasks.push(paintTexts);\n    window.addEventListener(\"rb-island-incoming\", paintTexts);");
    return start + script + end;
  });
}

function inject(html, css, js) {
  const block = "\n<style id=\"" + STYLE_ID + "\">" + css + "</style>\n" + MARKER + js + "</script>\n";
  if (/<\/body>\s*<\/html>\s*$/i.test(html)) {
    return html.replace(/(<\/body>\s*<\/html>\s*)$/i, (closing) => block + closing);
  }
  return html + block;
}

function patchMainGlass(html, avatarDataUri) {
  const cleanHtml = html
    .replace(/<style id="rb-app-splash-style">[\s\S]*?<\/style>\s*/g, "")
    .replace(/<div id="rb-app-splash">[\s\S]*?<\/div>\s*<script id="rb-app-splash-script">[\s\S]*?<\/script>\s*/g, "")
    .replace(/<style id="rb-main-glass-style">[\s\S]*?<\/style>\s*/g, "")
    .replace(/<script id="rb-main-glass-script">[\s\S]*?<\/script>\s*/g, "");

  const mainGlassCss = `
  /* ===== ruaxbonz Apple Liquid Glass — Main Window ===== */
  html body,
  html body.PC {
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif !important;
  }
  /* Thanh điều hướng trái (#main-tab) — dùng chính thanh trượt .u417-pl làm pill kính duy nhất, không chồng 2 khung */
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
  /* Cột danh sách hội thoại (#sidebarNav) */
  html body #sidebarNav,
  html body nav#sidebarNav {
    background: linear-gradient(180deg, rgba(13, 19, 34, 0.96) 0%, rgba(8, 12, 23, 0.98) 100%) !important;
    border-right: 1px solid rgba(255, 255, 255, 0.09) !important;
  }
  /* Ô tìm kiếm — giữ khung ngoài trong suốt, chỉ bo mềm riêng ô input tìm kiếm */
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
  /* Từng dòng hội thoại bo góc mềm chuẩn macOS */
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
  /* Menu popover & modal kính Apple */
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
  /* Header cuộc trò chuyện & thanh nhập tin nhắn */
  html body #header {
    background: rgba(13, 19, 35, 0.82) !important;
    backdrop-filter: blur(20px) saturate(170%) !important;
    -webkit-backdrop-filter: blur(20px) saturate(170%) !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09) !important;
  }
  /* Thanh nhập tin nhắn nổi dạng Apple Liquid Glass thống nhất (gom toolbar + ô nhập thành 1 thẻ kính nổi) */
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
  /* Thanh cuộn siêu mảnh trong suốt */
  html body ::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
  html body ::-webkit-scrollbar-track { background: transparent !important; }
  html body ::-webkit-scrollbar-thumb {
    background: rgba(148, 163, 184, 0.24) !important;
    border-radius: 999px !important;
  }
  html body ::-webkit-scrollbar-thumb:hover {
    background: rgba(148, 163, 184, 0.44) !important;
  }
  /* Màn hình chào trống (.chat-onboard) — thay thế chữ "hello" bằng thẻ kính Apple Liquid Glass */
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
    color: rgba(203, 213, 225, 0.84);
    padding: 4px 12px;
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
  /* Hồ sơ (Profile) hàng ngang chuẩn Apple Liquid Glass — ảnh bìa rộng trên, avatar+tên ngang giữa, thông tin chia 2 cột ngang song song */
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
  /* Hộp thoại Chỉnh sửa thông tin cá nhân / doanh nghiệp (.pi-edit-profile) — gọn cân đối, cuộn mượt, không cắt banner trên hay 2 viền input */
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
  /* Khi bật Turbo mode: tắt backdrop-filter nặng nhưng giữ nguyên bố cục kính đẹp */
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

  const mainGlassScript = `<script id="rb-main-glass-script">
(() => {
  const AVATAR = ${JSON.stringify(avatarDataUri || "")};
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
  window.addEventListener("DOMContentLoaded", () => {
    renderWelcomeHero();
    setInterval(renderWelcomeHero, 1200);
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

function buildHtml(originalHtml, css, js, avatarDataUri) {
  const cleaned = originalHtml.replace(CLEAN, "");
  const island = patchIsland(busyTimeout(cleaned));
  return patchMainGlass(inject(island, css, js), avatarDataUri);
}

const GPU_SWITCH_MARKER = "/* rb-turbo-gpu */";
const GPU_SWITCH_SNIPPET = GPU_SWITCH_MARKER + "\ntry { const _rbApp = require('electron').app; _rbApp.commandLine.appendSwitch('enable-gpu-rasterization'); _rbApp.commandLine.appendSwitch('enable-zero-copy'); _rbApp.commandLine.appendSwitch('ignore-gpu-blocklist'); } catch {}\n";

function patchMainJs(source) {
  // 1) Mở rộng cửa sổ Login dạng MacBook rộng (1040x660) và cho phép phóng to/kéo giãn.
  // 2) Tắt transparent:true trên cửa sổ chính để Windows DWM dùng opaque hardware compositing.
  // 3) Đổi AppUserModelId sang com.ruaxbonz.zalo để Taskbar Windows không bị dính cache icon Zalo cũ.
  return source
    .replace(
      /DEFAULT_LOGIN_WIDTH:\d+,DEFAULT_LOGIN_HEIGHT:\d+,MIN_LOGIN_WIDTH:\d+,MIN_LOGIN_HEIGHT:\d+/,
      "DEFAULT_LOGIN_WIDTH:1040,DEFAULT_LOGIN_HEIGHT:660,MIN_LOGIN_WIDTH:820,MIN_LOGIN_HEIGHT:560",
    )
    .replace(
      /minHeight:_e\.MIN_LOGIN_HEIGHT,frame:!1,transparent:![01],thickFrame:![01],hasShadow:![01](?:,backgroundColor:"#0d1117")?(?:,icon:require\("path"\)\.join\(process\.resourcesPath,"ruaxbonz\.(?:ico|png)"\))?,resizable:![01]/,
      'minHeight:_e.MIN_LOGIN_HEIGHT,frame:!1,transparent:!1,thickFrame:!0,hasShadow:!0,backgroundColor:"#0d1117",resizable:!0',
    )
    .replace('setAppUserModelId("com.vng.zalo")', 'setAppUserModelId("com.ruaxbonz.zalo")');
}

function patchLoginHtml(source, avatarDataUri) {
  const loginCss = `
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
  /* Dropdown menu ☰ nổi trên thẻ kính — 1 viền kính duy nhất chuẩn macOS */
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
  /* Nút cửa sổ & menu góc trên */
  html body i,
  html body svg,
  html body [class*="title-bar"] *,
  html body [class*="window"] button,
  html body .fa {
    color: rgba(240, 246, 255, 0.92) !important;
  }
  /* Bố cục full trang 2 cột đối xứng tuyệt đối 100% (cùng top: 50%, cùng height: 348px) */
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
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.38) !important;
    margin: 0 !important;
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
  /* Thẻ kính Apple Liquid Glass cho màn hình Chờ xác nhận trên điện thoại */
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
  /* Khung QR kính nổi — khóa tuyệt đối cùng top: 50% & height: 348px với thẻ trái ngay từ frame đầu */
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
  /* Thẻ hướng dẫn kính mờ bên dưới QR */
  .rb-glass-steps {
    margin: 14px 24px 0 !important;
    padding: 12px 16px !important;
    border-radius: 16px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.14) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  }
  /* Màn hình Đăng nhập với mật khẩu — thẻ kính gọn giữa trang, cách đều thanh trên/dưới */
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
  /* Ô nhập SĐT/mật khẩu sạch sẽ — không đè viền lên icon mắt & captcha */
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
  /* Màn hình loading khởi động */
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

    // 0) Trạng thái "Đăng nhập với mật khẩu" -> ẩn thẻ QR trái & gom form gọn thành thẻ kính giữa trang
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
      // Thêm mục "Đăng nhập qua mã QR" đúng vào menu chính 3 gạch (chứa Giới thiệu/About), KHÔNG nhét vào submenu Language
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

    // 1) Trạng thái "Quét mã đăng nhập thành công / Chờ xác nhận trên điện thoại" (Việt & Anh)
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

      // Ẩn tiêu đề cũ "ruaxbonz" và "Quét mã QR để đăng nhập" / "Scan QR to login"
      for (const el of appEl.querySelectorAll("h1, h2, h3, div, p, span")) {
        if (el.closest("#login-splash-screen") || el.closest("#rb-confirm-pill")) continue;
        const txt = (el.textContent || "").trim();
        if (el.childElementCount <= 1 && /^(?:ruaxbonz|Quét mã QR để đăng nhập|Scan QR to login|Log in with QR code)$/i.test(txt)) {
          el.classList.add("rb-hide-in-confirm");
        }
      }

      // Tìm khối bọc avatar + tên + thông báo và gắn class thẻ kính Apple Liquid Glass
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

    // 1) Gắn cột trái dạng fixed trên document.body (tự theo ngôn ngữ Việt / Anh)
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

    // Biến "Quét mã QR để đăng nhập" / "Scan QR to login" thành thanh pill kính Apple và ẩn logo chữ xanh cũ phía trên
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

    // 3) Chỉ hiện pill "Mã QR đã hết hạn" khi phần tử báo hết hạn / nút tải lại THỰC SỰ đang hiển thị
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

const UPDATER_PRELOAD_MARKER = "/* rb-updater-preload */";
const UPDATER_PRELOAD_SNIPPET = `\n${UPDATER_PRELOAD_MARKER}
try {
  const _rbElec = require("electron");
  if (_rbElec && _rbElec.contextBridge && _rbElec.ipcRenderer) {
    _rbElec.contextBridge.exposeInMainWorld("rbUpdater", {
      getVersion: () => _rbElec.ipcRenderer.invoke("rb-get-version"),
      check: () => _rbElec.ipcRenderer.invoke("rb-check-update"),
      apply: () => _rbElec.ipcRenderer.invoke("rb-apply-update"),
    });
  }
} catch {}\n`;

const UPDATER_MAIN_MARKER = "/* rb-updater-main */";
const UPDATER_MAIN_SNIPPET = `${UPDATER_MAIN_MARKER}
try {
  const { app: _rbUApp, ipcMain: _rbUIpc } = require("electron");
  const _rbFs = require("fs");
  const _rbPath = require("path");
  const _rbHttps = require("https");
  const _rbCp = require("child_process");
  const _RB_REPO = "VIETNAMIDS/zalo-bonz";
  const _RB_BRANCH = "main";
  const _RB_RAW = "https://raw.githubusercontent.com/" + _RB_REPO + "/" + _RB_BRANCH + "/";
  const _RB_DEFAULT_FILES = [
    "version.json",
    "bot/patcher/cli.js",
    "bot/local-chat.js",
    "bot/local-chat.css",
    "bot/local-performance.js",
    "bot/installer/avatar.png",
    "bot/installer/app-full.ico"
  ];
  const _rbInstallDir = () => _rbPath.resolve(_rbPath.dirname(process.execPath), "..");
  const _rbReadLocalVer = () => {
    const p = _rbPath.join(_rbInstallDir(), "bot", "version.json");
    try {
      if (_rbFs.existsSync(p)) return JSON.parse(_rbFs.readFileSync(p, "utf8"));
    } catch {}
    return { version: "25.2.2-glass.1", repo: _RB_REPO, branch: _RB_BRANCH };
  };
  const _rbFetchBuf = (url, depth = 0) => new Promise((resolve, reject) => {
    if (depth > 5) return reject(new Error("Too many redirects"));
    const req = _rbHttps.get(url, { headers: { "User-Agent": "ruaxbonz-updater" }, timeout: 25000 }, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        return resolve(_rbFetchBuf(res.headers.location, depth + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error("HTTP " + res.statusCode + " (" + url + ")"));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(new Error("Request timeout")); });
  });

  if (_rbUIpc && typeof _rbUIpc.handle === "function") {
    _rbUIpc.handle("rb-get-version", async () => ({ ok: true, local: _rbReadLocalVer(), repo: _RB_REPO }));
    _rbUIpc.handle("rb-check-update", async () => {
      try {
        const local = _rbReadLocalVer();
        const raw = await _rbFetchBuf(_RB_RAW + "version.json?t=" + Date.now());
        const remote = JSON.parse(raw.toString("utf8"));
        const hasUpdate = Boolean(remote && remote.version && remote.version !== local.version);
        return { ok: true, local, remote, hasUpdate, repo: _RB_REPO };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
    _rbUIpc.handle("rb-apply-update", async () => {
      try {
        const installDir = _rbInstallDir();
        const botDir = _rbPath.join(installDir, "bot");
        const stageDir = _rbPath.join(botDir, "_update_staging");
        const asarPath = _rbPath.join(_rbPath.dirname(process.execPath), "resources", "app.asar");
        const origAsar = asarPath + ".before-local-bot";
        const launcherExe = _rbFs.existsSync(_rbPath.join(installDir, "Zalo.exe"))
          ? _rbPath.join(installDir, "Zalo.exe")
          : process.execPath;

        const verRaw = await _rbFetchBuf(_RB_RAW + "version.json?t=" + Date.now());
        const remote = JSON.parse(verRaw.toString("utf8"));
        const files = Array.isArray(remote.files) && remote.files.length ? remote.files : _RB_DEFAULT_FILES;

        _rbFs.rmSync(stageDir, { recursive: true, force: true });
        _rbFs.mkdirSync(stageDir, { recursive: true });
        let count = 0;
        for (const rel of files) {
          if (typeof rel !== "string" || rel.includes("..") || rel.startsWith("/")) continue;
          const data = rel === "version.json" ? verRaw : await _rbFetchBuf(_RB_RAW + rel + "?t=" + Date.now());
          if (!data || !data.length) throw new Error("Empty file: " + rel);
          const outRel = rel === "version.json" ? "bot/version.json" : rel;
          const dest = _rbPath.join(stageDir, outRel);
          _rbFs.mkdirSync(_rbPath.dirname(dest), { recursive: true });
          _rbFs.writeFileSync(dest, data);
          count++;
        }

        const psPath = _rbPath.join(botDir, "_apply_update.ps1");
        const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
        const psScript = [
          "$ErrorActionPreference = 'Stop'",
          "Start-Sleep -Milliseconds 1200",
          "for ($i = 0; $i -lt 15; $i++) {",
          "  $p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue",
          "  if (-not $p) { break }",
          "  if ($i -ge 4) { $p | Stop-Process -Force -ErrorAction SilentlyContinue }",
          "  Start-Sleep -Milliseconds 400",
          "}",
          "$installDir = " + q(installDir),
          "$stageBot = Join-Path " + q(stageDir) + " 'bot'",
          "$targetBot = " + q(botDir),
          "if (Test-Path $stageBot) { Copy-Item -Path (Join-Path $stageBot '*') -Destination $targetBot -Recurse -Force }",
          "$asar = " + q(asarPath),
          "$orig = " + q(origAsar),
          "if (Test-Path $orig) { Copy-Item -Path $orig -Destination $asar -Force }",
          "$env:ELECTRON_RUN_AS_NODE = '1'",
          "& " + q(process.execPath) + " (Join-Path $targetBot 'patcher\\cli.js') --no-pause $asar | Out-Null",
          "Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue",
          "Remove-Item -Path " + q(stageDir) + " -Recurse -Force -ErrorAction SilentlyContinue",
          "Start-Process -FilePath " + q(launcherExe),
          "Remove-Item -Path " + q(psPath) + " -Force -ErrorAction SilentlyContinue"
        ].join("\\r\\n");
        _rbFs.writeFileSync(psPath, psScript, "utf8");

        const child = _rbCp.spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", psPath], {
          detached: true,
          stdio: "ignore",
          windowsHide: true,
        });
        child.unref();
        setTimeout(() => { try { _rbUApp.quit(); } catch {} }, 900);
        return { ok: true, version: remote.version || "latest", count, restarting: true };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
  }
} catch {}\n`;

function patchPreloadJs(source) {
  if (source.includes(UPDATER_PRELOAD_MARKER)) return source;
  return source + UPDATER_PRELOAD_SNIPPET;
}

function patchBootstrapJs(source) {
  let out = source;
  if (!out.includes(GPU_SWITCH_MARKER)) out = GPU_SWITCH_SNIPPET + out;
  if (!out.includes(UPDATER_MAIN_MARKER)) out = UPDATER_MAIN_SNIPPET + out;
  return out;
}

function updateEntryMeta(entry, offset, data) {
  entry.offset = String(offset);
  entry.size = data.length;
  if (entry.integrity && typeof entry.integrity === "object") {
    const blockSize = entry.integrity.blockSize || 4 * 1024 * 1024;
    entry.integrity.hash = digest(data);
    entry.integrity.blockSize = blockSize;
    entry.integrity.blocks = [];
    for (let i = 0; i < data.length; i += blockSize) {
      entry.integrity.blocks.push(digest(data.subarray(i, i + blockSize)));
    }
  }
}

function rebuild(original, parsed, replacements) {
  const { tree, dataStart } = parsed;
  const chunks = [original.subarray(dataStart)];
  let cursor = original.length - dataStart;
  for (const { entry, data } of replacements) {
    updateEntryMeta(entry, cursor, data);
    chunks.push(data);
    cursor += data.length;
  }
  return Buffer.concat([makeHeader(tree), ...chunks]);
}

/* ------------------------------------------------------------------ */
/* Phát hiện app.asar                                                  */
/* ------------------------------------------------------------------ */
function looksLikeZalo(archivePath) {
  try {
    const fd = fs.openSync(archivePath, "r");
    try {
      const head = Buffer.alloc(16);
      if (fs.readSync(fd, head, 0, 16, 0) < 16) return false;
      if (head.readUInt32LE(0) !== 4) return false;
      const jsonSize = head.readUInt32LE(12);
      if (jsonSize <= 0 || jsonSize > 64 * 1024 * 1024) return false;
      const buf = Buffer.alloc(16 + jsonSize);
      fs.readSync(fd, buf, 0, buf.length, 0);
      const tree = JSON.parse(buf.toString("utf8", 16, 16 + jsonSize));
      return !!(tree.files && tree.files["pc-dist"] && tree.files["pc-dist"].files["index.html"]);
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

function scanDir(root, depth, out) {
  if (depth < 0) return;
  let entries;
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return; }
  for (const item of entries) {
    if (!item.isDirectory()) continue;
    if (item.name === "node_modules" || item.name.startsWith(".")) continue;
    const dir = path.join(root, item.name);
    const candidate = path.join(dir, "resources", "app.asar");
    if (fs.existsSync(candidate) && looksLikeZalo(candidate)) out.push(candidate);
    scanDir(dir, depth - 1, out);
  }
}

function detect(exeDir) {
  const found = [];
  const add = (p) => { if (p) { try { const r = path.resolve(p); if (fs.existsSync(r) && looksLikeZalo(r)) found.push(r); } catch {} } };
  const env = process.env;

  // 1) Cạnh exe (bản portable ruaxbonz)
  add(path.join(exeDir, "Zalo-25.2.2", "resources", "app.asar"));
  add(path.join(exeDir, "..", "Zalo-25.2.2", "resources", "app.asar"));
  add(path.join(exeDir, "resources", "app.asar"));
  add(path.join(exeDir, "..", "resources", "app.asar"));
  add(path.join(exeDir, "app.asar"));

  // 2) Quét nông quanh thư mục exe
  scanDir(exeDir, 3, found);
  scanDir(path.join(exeDir, ".."), 2, found);

  // 3) Đường cài đặt phổ biến của Zalo PC
  if (env.LOCALAPPDATA) {
    add(path.join(env.LOCALAPPDATA, "Programs", "Zalo", "resources", "app.asar"));
    add(path.join(env.LOCALAPPDATA, "Zalo", "resources", "app.asar"));
    add(path.join(env.LOCALAPPDATA, "Programs", "ruaxbonz", "Zalo-25.2.2", "resources", "app.asar"));
  }
  if (env.APPDATA) add(path.join(env.APPDATA, "Zalo", "resources", "app.asar"));
  add("C:/Program Files/Zalo/resources/app.asar");
  add("C:/Program Files (x86)/Zalo/resources/app.asar");

  return [...new Set(found)];
}

function resolveTarget(input) {
  if (!input) return null;
  let target = path.resolve(input.replace(/^"+|"+$/g, ""));
  if (!fs.existsSync(target)) return null;
  if (fs.statSync(target).isDirectory()) {
    const tries = [
      path.join(target, "resources", "app.asar"),
      path.join(target, "Zalo-25.2.2", "resources", "app.asar"),
      path.join(target, "app.asar"),
    ];
    for (const t of tries) if (fs.existsSync(t) && looksLikeZalo(t)) return t;
    const out = [];
    scanDir(target, 4, out);
    return out[0] || null;
  }
  return looksLikeZalo(target) ? target : null;
}

/* ------------------------------------------------------------------ */
/* Cài / khôi phục                                                     */
/* ------------------------------------------------------------------ */
function install(archivePath, { dryRun } = {}) {
  const original = fs.readFileSync(archivePath);
  const parsed = readArchive(original);
  const { css, js } = assets();
  const avatarPngPath = path.join(__dirname, "..", "installer", "avatar.png");
  const avatarDataUri = fs.existsSync(avatarPngPath)
    ? "data:image/png;base64," + fs.readFileSync(avatarPngPath).toString("base64")
    : "";
  const updatedHtml = buildHtml(parsed.html.toString("utf8"), css, js, avatarDataUri);
  const updated = Buffer.from(updatedHtml, "utf8");

  const replacements = [];
  if (!parsed.html.equals(updated)) {
    replacements.push({ key: "html", entry: parsed.entry, data: updated });
  }
  let updatedMain = parsed.mainJs;
  if (parsed.mainEntry && parsed.mainJs) {
    const patchedMain = Buffer.from(patchMainJs(parsed.mainJs.toString("utf8")), "utf8");
    if (!parsed.mainJs.equals(patchedMain)) {
      updatedMain = patchedMain;
      replacements.push({ key: "mainJs", entry: parsed.mainEntry, data: patchedMain });
    }
  }
  let updatedBoot = parsed.bootJs;
  if (parsed.bootEntry && parsed.bootJs) {
    const patchedBoot = Buffer.from(patchBootstrapJs(parsed.bootJs.toString("utf8")), "utf8");
    if (!parsed.bootJs.equals(patchedBoot)) {
      updatedBoot = patchedBoot;
      replacements.push({ key: "bootJs", entry: parsed.bootEntry, data: patchedBoot });
    }
  }
  if (parsed.preloadEntry && parsed.preloadJs) {
    const patchedPreload = Buffer.from(patchPreloadJs(parsed.preloadJs.toString("utf8")), "utf8");
    if (!parsed.preloadJs.equals(patchedPreload)) {
      replacements.push({ key: "preloadJs", entry: parsed.preloadEntry, data: patchedPreload });
    }
  }
  const customFavPath = path.join(__dirname, "..", "installer", "app-full.ico");
  if (parsed.favEntry && parsed.favIco && fs.existsSync(customFavPath)) {
    const customFav = fs.readFileSync(customFavPath);
    if (!parsed.favIco.equals(customFav)) {
      replacements.push({ key: "favIco", entry: parsed.favEntry, data: customFav });
    }
  }
  if (parsed.loginEntry && parsed.loginHtml) {
    const patchedLogin = Buffer.from(patchLoginHtml(parsed.loginHtml.toString("utf8"), avatarDataUri), "utf8");
    if (!parsed.loginHtml.equals(patchedLogin)) {
      replacements.push({ key: "loginHtml", entry: parsed.loginEntry, data: patchedLogin });
    }
  }

  if (replacements.length === 0) return { changed: false, archivePath };

  const next = rebuild(original, parsed, replacements);
  const verify = readArchive(next);
  if (!verify.html.equals(updated)) throw new Error("Rebuilt archive verification failed (index.html)");
  if (updatedMain && !verify.mainJs.equals(updatedMain)) throw new Error("Rebuilt archive verification failed (main.js)");
  if (updatedBoot && !verify.bootJs.equals(updatedBoot)) throw new Error("Rebuilt archive verification failed (bootstrap.js)");

  if (dryRun) return { changed: true, archivePath, dryRun: true, size: updated.length };

  const backup = archivePath + BACKUP_SUFFIX;
  if (!fs.existsSync(backup)) fs.copyFileSync(archivePath, backup, fs.constants.COPYFILE_EXCL);

  const staged = archivePath + ".turbo.pending";
  fs.writeFileSync(staged, next);
  try {
    fs.renameSync(staged, archivePath);
  } catch (error) {
    try { fs.unlinkSync(staged); } catch {}
    if (["EPERM", "EBUSY", "EACCES"].includes(error.code)) {
      const busy = new Error("Zalo đang mở, không ghi được app.asar. Tắt hẳn Zalo rồi chạy lại.");
      busy.code = error.code;
      throw busy;
    }
    throw error;
  }
  const final = readArchive(fs.readFileSync(archivePath));
  if (!final.html.equals(updated)) throw new Error("Installed verification failed (index.html)");
  if (updatedMain && !final.mainJs.equals(updatedMain)) throw new Error("Installed verification failed (main.js)");
  if (updatedBoot && !final.bootJs.equals(updatedBoot)) throw new Error("Installed verification failed (bootstrap.js)");
  return { changed: true, archivePath, backup };
}

function restore(archivePath) {
  const backup = archivePath + BACKUP_SUFFIX;
  if (!fs.existsSync(backup)) throw new Error("Không tìm thấy backup: " + backup);
  const staged = archivePath + ".restore.pending";
  fs.copyFileSync(backup, staged);
  try {
    fs.renameSync(staged, archivePath);
  } catch (error) {
    try { fs.unlinkSync(staged); } catch {}
    if (["EPERM", "EBUSY", "EACCES"].includes(error.code)) throw new Error("Zalo đang mở, không ghi được app.asar. Tắt hẳn Zalo rồi chạy lại.");
    throw error;
  }
  return backup;
}

/* ------------------------------------------------------------------ */
/* Thông tin chi tiết máy & phiên bản Zalo                             */
/* ------------------------------------------------------------------ */
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "N/A";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return value.toFixed(i >= 2 ? 2 : 0) + " " + units[i];
}

function formatUptime(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return (d ? d + "d " : "") + h + "h " + m + "m";
}

function runPowerShell(script, timeout = 3000) {
  if (process.platform !== "win32") return "";
  try {
    return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      timeout,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function collectSystemInfo(archivePath) {
  const cpus = os.cpus() || [];
  const totalRam = os.totalmem();
  const freeRam = os.freemem();
  const usedRam = totalRam - freeRam;
  let user = "unknown";
  try { user = os.userInfo().username; } catch {}

  let gpu = [];
  if (process.platform === "win32") {
    const rawGpu = runPowerShell("(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join '|'");
    if (rawGpu) gpu = rawGpu.split("|").map((s) => s.trim()).filter(Boolean);
  }

  let disk = null;
  if (archivePath && typeof fs.statfsSync === "function") {
    try {
      const stat = fs.statfsSync(path.dirname(archivePath));
      const total = Number(stat.blocks) * Number(stat.bsize);
      const free = Number(stat.bavail) * Number(stat.bsize);
      disk = {
        drive: path.parse(archivePath).root,
        totalBytes: total,
        freeBytes: free,
        total: formatBytes(total),
        free: formatBytes(free),
      };
    } catch {}
  }

  return {
    hostname: os.hostname(),
    user,
    os: (typeof os.version === "function" ? os.version() : os.type()) + " (" + os.release() + ")",
    platform: process.platform,
    arch: os.arch(),
    uptime: formatUptime(os.uptime()),
    cpu: {
      model: cpus[0] ? cpus[0].model.trim() : "Unknown",
      threads: cpus.length,
      speedMhz: cpus[0] ? cpus[0].speed : 0,
    },
    memory: {
      totalBytes: totalRam,
      usedBytes: usedRam,
      freeBytes: freeRam,
      total: formatBytes(totalRam),
      used: formatBytes(usedRam),
      free: formatBytes(freeRam),
      usedPercent: totalRam ? Math.round((usedRam / totalRam) * 100) : 0,
    },
    gpu: gpu.length ? gpu : ["Không xác định"],
    disk,
    nodeVersion: process.version,
  };
}

function collectZaloInfo(archivePath) {
  const stat = fs.statSync(archivePath);
  const original = fs.readFileSync(archivePath);
  const parsed = readArchive(original);

  let pkg = null;
  try {
    const pkgEntry = parsed.tree.files && parsed.tree.files["package.json"];
    if (pkgEntry) {
      pkg = JSON.parse(readEntry(original, parsed.dataStart, pkgEntry).toString("utf8"));
    }
  } catch {}

  const html = parsed.html.toString("utf8");
  const mainJs = parsed.mainJs ? parsed.mainJs.toString("utf8") : "";
  const bootJs = parsed.bootJs ? parsed.bootJs.toString("utf8") : "";

  const backupPath = archivePath + BACKUP_SUFFIX;
  const hasBackup = fs.existsSync(backupPath);
  const backupSize = hasBackup ? fs.statSync(backupPath).size : 0;

  let running = { count: 0, ramMB: 0 };
  if (process.platform === "win32") {
    const rawProc = runPowerShell("$p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue; if ($p) { $sum = ($p | Measure-Object WorkingSet64 -Sum).Sum; \"$($p.Count)|$([math]::Round($sum/1MB,1))\" } else { '0|0' }", 2500);
    const parts = rawProc.split("|");
    if (parts.length === 2) {
      running = { count: Number(parts[0]) || 0, ramMB: Number(parts[1]) || 0 };
    }
  }

  return {
    archivePath,
    installDir: path.dirname(path.dirname(archivePath)),
    appName: pkg?.name || "Zalo",
    version: pkg?.version || "Không rõ",
    description: pkg?.description || "",
    archiveSizeBytes: stat.size,
    archiveSize: formatBytes(stat.size),
    lastModified: stat.mtime.toISOString(),
    patches: {
      ruaxbonzMod: html.includes("ruaxbonz-theme-script") || html.includes("u459-script"),
      localBotTurbo: html.includes(MARKER),
      mainWindowOpaque: mainJs.includes("transparent:!1,thickFrame:!0"),
      gpuStartupFlags: bootJs.includes(GPU_SWITCH_MARKER),
    },
    backup: {
      exists: hasBackup,
      path: backupPath,
      size: hasBackup ? formatBytes(backupSize) : null,
    },
    running,
  };
}

function printInfo(sys, zalo, detailed = true) {
  console.log("--- THÔNG TIN MÁY ---");
  console.log("  Máy / User : " + sys.hostname + " / " + sys.user);
  console.log("  Hệ điều hành: " + sys.os + " [" + sys.arch + "]");
  console.log("  CPU        : " + sys.cpu.model + " (" + sys.cpu.threads + " luồng)");
  console.log("  RAM        : " + sys.memory.used + " / " + sys.memory.total + " (" + sys.memory.usedPercent + "%, trống " + sys.memory.free + ")");
  console.log("  GPU        : " + sys.gpu.join(" + "));
  if (detailed) {
    if (sys.disk) console.log("  Ổ đĩa Zalo : " + sys.disk.drive + " trống " + sys.disk.free + " / " + sys.disk.total);
    console.log("  Uptime     : " + sys.uptime);
  }
  if (zalo) {
    console.log("--- THÔNG TIN ZALO PC ---");
    console.log("  Ứng dụng   : " + zalo.appName + " v" + zalo.version + (zalo.description ? " (" + zalo.description + ")" : ""));
    console.log("  Đường dẫn  : " + zalo.archivePath);
    console.log("  Dung lượng : " + zalo.archiveSize + " (cập nhật: " + new Date(zalo.lastModified).toLocaleString() + ")");
    console.log("  Đang chạy  : " + (zalo.running.count > 0 ? ("Có (" + zalo.running.count + " tiến trình, " + zalo.running.ramMB + " MB RAM)") : "Không"));
    if (detailed) {
      const flag = (v) => (v ? "Đã bật" : "Chưa");
      console.log("  Mod nền    : " + (zalo.patches.ruaxbonzMod ? "ruaxbonz" : "Zalo gốc"));
      console.log("  Bot + Turbo: " + flag(zalo.patches.localBotTurbo));
      console.log("  Tối ưu DWM : " + flag(zalo.patches.mainWindowOpaque));
      console.log("  Cờ GPU     : " + flag(zalo.patches.gpuStartupFlags));
      console.log("  Backup gốc : " + (zalo.backup.exists ? ("Có (" + zalo.backup.size + ")") : "Chưa tạo"));
    }
  }
  console.log("--------------------------------------------");
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */
function ask(question) {
  return new Promise((resolve) => {
    const rl = require("node:readline").createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => { rl.close(); resolve(answer); });
  });
}

function pause(message) {
  return ask(message).catch(() => {});
}

async function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  const paths = argv.filter((a) => !a.startsWith("--"));
  const wantInfo = flags.has("--info");
  const wantJson = flags.has("--json");
  const wantRestore = flags.has("--restore");
  const dryRun = flags.has("--check");
  const noPause = flags.has("--no-pause") || wantJson;

  if (!wantJson) {
    console.log("============================================");
    console.log("  ruaxbonz Turbo Patcher");
    console.log("============================================");
  }

  let target = paths.length ? resolveTarget(paths[0]) : null;
  if (paths.length && !target) {
    console.error("[X] Đường dẫn không phải Zalo/app.asar hợp lệ: " + paths[0]);
    if (!noPause) await pause("Nhấn Enter để thoát...");
    process.exit(1);
  }

  if (!target) {
    let isSea = false;
    try { isSea = require("node:sea").isSea(); } catch {}
    // Khi chạy exe: dò quanh file exe. Khi chạy qua npm/npx: dò theo thư mục hiện tại.
    const bases = [];
    bases.push(process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath));
    if (!isSea) bases.push(process.cwd());
    const hits = [...new Set(bases.flatMap((base) => detect(base)))];
    if (hits.length === 1) {
      target = hits[0];
    } else if (hits.length > 1 && !wantJson) {
      console.log("Tìm thấy nhiều bản Zalo:");
      hits.forEach((hit, i) => console.log("  [" + (i + 1) + "] " + hit));
      const answer = await ask("Chọn số (1-" + hits.length + "): ");
      const index = Number(answer) - 1;
      target = hits[index] || null;
    } else if (hits.length > 1) {
      target = hits[0];
    }
    if (!target && !wantInfo) {
      console.log("Không tự dò được Zalo. Kéo-thả thư mục Zalo (hoặc file app.asar) vào đây:");
      const answer = await ask("Đường dẫn: ");
      target = resolveTarget(answer.trim());
    }
  }

  if (wantInfo) {
    const sys = collectSystemInfo(target);
    const zalo = target ? collectZaloInfo(target) : null;
    if (wantJson) {
      console.log(JSON.stringify({ system: sys, zalo }, null, 2));
    } else {
      printInfo(sys, zalo, true);
      if (!zalo) console.log("[!] Không tìm thấy Zalo/app.asar trên đường dẫn mặc định.");
      if (!noPause) await pause("Nhấn Enter để thoát...");
    }
    return;
  }

  if (!target) {
    console.error("[X] Không tìm thấy app.asar. Kéo thả đúng thư mục cài Zalo vào file exe này.");
    if (!noPause) await pause("Nhấn Enter để thoát...");
    process.exit(1);
  }

  const sys = collectSystemInfo(target);
  const zalo = collectZaloInfo(target);
  printInfo(sys, zalo, false);

  if (wantRestore) {
    const backup = restore(target);
    console.log("[OK] Đã khôi phục từ backup: " + backup);
    if (!noPause) await pause("Nhấn Enter để thoát...");
    return;
  }

  console.log(dryRun ? "[..] Đang kiểm tra..." : "[..] Đang vá app.asar...");
  const result = install(target, { dryRun });

  if (!result.changed) {
    console.log("[OK] Bản tối ưu đã có sẵn, không cần làm gì.");
  } else if (dryRun) {
    console.log("[OK] Có thể vá. Html mới: " + result.size + " bytes.");
  } else {
    console.log("[OK] Đã cài bản tối ưu vào app.asar.");
    console.log("     Backup: " + result.backup);
    console.log("     Mở Zalo -> Bot local -> /menu -> bật \"Siêu mượt\".");
  }

  if (!noPause) await pause("Nhấn Enter để thoát...");
}

main().catch(async (error) => {
  console.error("[X] Lỗi: " + (error && error.message ? error.message : error));
  if (!process.argv.includes("--no-pause")) await pause("Nhấn Enter để thoát...");
  process.exit(1);
});
