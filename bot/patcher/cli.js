#!/usr/bin/env node
"use strict";
process.noAsar = true;

const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const { 读取归档, 重建归档 } = require("./asar");
const { 采集电脑信息, 采集应用信息, printInfo } = require("./sysinfo");
const { 修补主进程脚本, 修补预加载脚本, 修补引导脚本 } = require("./updater-ipc");
const { 注入主界面玻璃 } = require("./main-glass");
const { 修补登录页面 } = require("./login-glass");
const { 修补精简页面 } = require("./compact-glass");

const STYLE_ID = "rb-local-chat-style";
const MARKER = '<script id="rb-local-chat">';
const CLEAN = /\n?<style id="rb-local-chat-style">[\s\S]*?<\/style>\s*<script id="rb-local-chat">[\s\S]*?<\/script>\n?/g;
const BACKUP_SUFFIX = ".before-local-bot";

function 读取资源(name) {
  const fromRoot = path.join(__dirname, "..", name);
  if (fs.existsSync(fromRoot)) return fs.readFileSync(fromRoot, "utf8");
  const fromHere = path.join(__dirname, name);
  if (fs.existsSync(fromHere)) return fs.readFileSync(fromHere, "utf8");
  throw new Error("Không tìm thấy tệp nhúng: " + name);
}

function assets() {
  const performance = 读取资源("local-performance.js");
  const updaterUi = 读取资源("local-updater-ui.js");
  const speedUi = 读取资源("local-speed-ui.js");
  const cleanUi = 读取资源("local-clean-ui.js");
  const moveUi = 读取资源("local-move-ui.js");
  const settingUi = 读取资源("local-setting-ui.js");
  const settingData = 读取资源("local-setting-data.js");
  const settingMore = 读取资源("local-setting-more.js");
  const settingExtra = 读取资源("local-setting-extra.js");
  const helpUi = 读取资源("local-help-ui.js");
  const resUi = 读取资源("local-resources-ui.js");
  const modIcons = 读取资源("local-model-icons.js");
  const r9Tabs = 读取资源("local-r9-dash-tabs.js");
  const r9Ui = 读取资源("local-r9-ui.js");
  const aiMd = 读取资源("local-ai-md.js");
  const aiCap = 读取资源("local-ai-cap.js");
  const aiUi = 读取资源("local-ai-ui.js");
  const chat = 读取资源("local-chat.js");
  return {
    css: 读取资源("local-chat.css") + "\n" + 读取资源("local-updater.css") + "\n" + 读取资源("local-clean.css") + "\n" + 读取资源("local-r9-ui.css"),
    js: performance + "\n" + updaterUi + "\n" + speedUi + "\n" + cleanUi + "\n" + moveUi + "\n" + settingUi + "\n" + settingData + "\n" + settingMore + "\n" + settingExtra + "\n" + helpUi + "\n" + resUi + "\n" + modIcons + "\n" + r9Tabs + "\n" + r9Ui + "\n" + aiMd + "\n" + aiCap + "\n" + aiUi + "\n" + chat,
  };
}

function 优化调度延迟(html) {

  let out = html.replace(
    /setTimeout\(function \(\) \{[\s\S]{0,220}runAll[\s\S]{0,120}\}, (?:document\.documentElement\.classList\.contains\("rb-low-power"\) \? \d+ : 180|180)\);/,
    'setTimeout(function () { var lp = document.documentElement.classList.contains("rb-low-power"); if (lp && document.hidden) { scheduled = false; return; } if (lp && typeof requestIdleCallback === "function") requestIdleCallback(runAll, { timeout: 1000 }); else requestAnimationFrame(runAll); }, document.documentElement.classList.contains("rb-low-power") ? 2500 : 180);',
  );

  out = out.replace(
    '    obs.observe(document.body, { childList: true, subtree: true });\n    tryInjectSettings();',
    '    tryInjectSettings();',
  );
  return out;
}

function 修补灵动岛(html) {
  const islandPattern = /(<script id="u459-script">)([\s\S]*?)(<\/script>)/;
  if (!islandPattern.test(html)) return html;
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


function 构建主页面(originalHtml, css, js, avatarDataUri) {
  const cleaned = originalHtml.replace(CLEAN, "");
  const island = 修补灵动岛(优化调度延迟(cleaned));
  return 注入主界面玻璃(inject(island, css, js), avatarDataUri);
}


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

  add(path.join(exeDir, "Zalo-25.2.2", "resources", "app.asar"));
  add(path.join(exeDir, "..", "Zalo-25.2.2", "resources", "app.asar"));
  add(path.join(exeDir, "resources", "app.asar"));
  add(path.join(exeDir, "..", "resources", "app.asar"));
  add(path.join(exeDir, "app.asar"));

  scanDir(exeDir, 3, found);
  scanDir(path.join(exeDir, ".."), 2, found);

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

function install(archivePath, { dryRun } = {}) {
  const original = fs.readFileSync(archivePath);
  const parsed = 读取归档(original);
  const { css, js } = assets();
  const avatarPngPath = path.join(__dirname, "..", "installer", "avatar.png");
  const avatarDataUri = fs.existsSync(avatarPngPath)
    ? "data:image/png;base64," + fs.readFileSync(avatarPngPath).toString("base64")
    : "";
  const updatedHtml = 构建主页面(parsed.html.toString("utf8"), css, js, avatarDataUri);
  const updated = Buffer.from(updatedHtml, "utf8");

  const replacements = [];
  if (!parsed.html.equals(updated)) {
    replacements.push({ key: "html", entry: parsed.entry, data: updated });
  }
  let updatedMain = parsed.mainJs;
  if (parsed.mainEntry && parsed.mainJs) {
    const patchedMain = Buffer.from(修补主进程脚本(parsed.mainJs.toString("utf8")), "utf8");
    if (!parsed.mainJs.equals(patchedMain)) {
      updatedMain = patchedMain;
      replacements.push({ key: "mainJs", entry: parsed.mainEntry, data: patchedMain });
    }
  }
  let updatedBoot = parsed.bootJs;
  if (parsed.bootEntry && parsed.bootJs) {
    const patchedBoot = Buffer.from(修补引导脚本(parsed.bootJs.toString("utf8")), "utf8");
    if (!parsed.bootJs.equals(patchedBoot)) {
      updatedBoot = patchedBoot;
      replacements.push({ key: "bootJs", entry: parsed.bootEntry, data: patchedBoot });
    }
  }
  if (parsed.preloadEntry && parsed.preloadJs) {
    const patchedPreload = Buffer.from(修补预加载脚本(parsed.preloadJs.toString("utf8")), "utf8");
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
    const patchedLogin = Buffer.from(修补登录页面(parsed.loginHtml.toString("utf8"), avatarDataUri), "utf8");
    if (!parsed.loginHtml.equals(patchedLogin)) {
      replacements.push({ key: "loginHtml", entry: parsed.loginEntry, data: patchedLogin });
    }
  }
  let updatedCompact = parsed.compactHtml;
  if (parsed.compactEntry && parsed.compactHtml) {
    const patchedCompact = Buffer.from(修补精简页面(parsed.compactHtml.toString("utf8"), avatarDataUri), "utf8");
    if (!parsed.compactHtml.equals(patchedCompact)) {
      updatedCompact = patchedCompact;
      replacements.push({ key: "compactHtml", entry: parsed.compactEntry, data: patchedCompact });
    }
  }

  if (replacements.length === 0) return { changed: false, archivePath };

  const next = 重建归档(original, parsed, replacements);
  const verify = 读取归档(next);
  if (!verify.html.equals(updated)) throw new Error("Rebuilt archive verification failed (index.html)");
  if (updatedMain && !verify.mainJs.equals(updatedMain)) throw new Error("Rebuilt archive verification failed (main.js)");
  if (updatedBoot && !verify.bootJs.equals(updatedBoot)) throw new Error("Rebuilt archive verification failed (bootstrap.js)");
  if (updatedCompact && !verify.compactHtml.equals(updatedCompact)) throw new Error("Rebuilt archive verification failed (compact-app.html)");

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
  const final = 读取归档(fs.readFileSync(archivePath));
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
    const sys = 采集电脑信息(target);
    const zalo = target ? 采集应用信息(target) : null;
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

  const sys = 采集电脑信息(target);
  const zalo = 采集应用信息(target);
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

