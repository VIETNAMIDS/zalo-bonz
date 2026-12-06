"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const archive = path.resolve(__dirname, "../Zalo-25.2.2/resources/app.asar");
const marker = '<script id="rb-local-chat">';
const digest = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

function readArchive(buffer) {
  const headerSize = buffer.readUInt32LE(4);
  const jsonSize = buffer.readUInt32LE(12);
  const dataStart = 8 + headerSize;
  if (buffer.readUInt32LE(0) !== 4 || 16 + jsonSize > dataStart || dataStart > buffer.length) {
    throw new Error("ASAR header invalid");
  }
  const tree = JSON.parse(buffer.toString("utf8", 16, 16 + jsonSize));
  const entry = tree.files["pc-dist"].files["index.html"];
  const start = dataStart + Number(entry.offset);
  const html = buffer.subarray(start, start + entry.size);
  if (html.length !== entry.size || entry.integrity?.hash !== digest(html)) {
    throw new Error("ASAR entry integrity mismatch");
  }
  return { tree, entry, html, dataStart };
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

const original = fs.readFileSync(archive);
const { tree, entry, html, dataStart } = readArchive(original);
const originalHtml = html.toString("utf8");
if (!originalHtml.includes("ruaxbonz-hello") || !/<\/body>\s*<\/html>\s*$/i.test(originalHtml)) {
  throw new Error("Expected customized ruaxbonz renderer not found");
}
const cleaned = originalHtml.replace(/\n<style id="rb-local-chat-style">[\s\S]*?<\/style>\n<script id="rb-local-chat">[\s\S]*?<\/script>\n/, "");
const islandPattern = /(<script id="u459-script">)([\s\S]*?)(<\/script>)/;
if (!islandPattern.test(cleaned)) throw new Error("Dynamic Island script not found");
const patched = cleaned.replace(islandPattern, (whole, start, script, end) => {
  if (script.includes("rb-island-incoming")) return whole;
  const latest = /  function readZaloLatest\(\) \{[\s\S]*?(?=  function paintTexts)/;
  const open = /        var first = document\.querySelector\("\.conv-item"\);\s*if \(first\) first\.click\(\);/;
  if (!latest.test(script) || !open.test(script)) throw new Error("Dynamic Island format changed");
  script = script.replace(latest, `  function readZaloLatest() {
    return window.__rbIslandIncoming || { unread: "", sender: "ruaxbonz", preview: "Chưa có tin mới", avatar: "" };
  }

`);
  script = script.replace(open, "        window.__rbIslandIncoming?.open();");
  script = script.replace("    var info = readZaloLatest();", "    var info = readZaloLatest();\n    root.querySelector('[data-a=\"openchat\"]').disabled = !info.open;");
  script = script.replace("    window.__rbTasks.push(paintTexts);", "    window.__rbTasks.push(paintTexts);\n    window.addEventListener(\"rb-island-incoming\", paintTexts);");
  return start + script + end;
});
const css = fs.readFileSync(path.join(__dirname, "local-chat.css"), "utf8");
const js = ["local-performance.js", "local-chat.js"]
  .map((file) => fs.readFileSync(path.join(__dirname, file), "utf8"))
  .join("\n");
const paced = patched
  .replace(
    /setTimeout\(function \(\) \{[\s\S]{0,220}runAll[\s\S]{0,120}\}, (?:document\.documentElement\.classList\.contains\("rb-low-power"\) \? \d+ : 180|180)\);/,
    'setTimeout(function () { var lp = document.documentElement.classList.contains("rb-low-power"); if (lp && document.hidden) { scheduled = false; return; } if (lp && typeof requestIdleCallback === "function") requestIdleCallback(runAll, { timeout: 1000 }); else requestAnimationFrame(runAll); }, document.documentElement.classList.contains("rb-low-power") ? 2500 : 180);',
  )
  .replace(
    '    obs.observe(document.body, { childList: true, subtree: true });\n    tryInjectSettings();',
    '    tryInjectSettings();',
  );
const updated = Buffer.from(paced.replace(/<\/body>\s*<\/html>\s*$/i, (closing) =>
  '\n<style id="rb-local-chat-style">' + css + '</style>\n' + marker + js + '</script>\n' + closing));
if (html.equals(updated)) {
  console.log("Bot local already installed.");
  process.exit(0);
}

entry.offset = String(original.length - dataStart);
entry.size = updated.length;
entry.integrity.hash = digest(updated);
entry.integrity.blocks = [];
for (let i = 0; i < updated.length; i += entry.integrity.blockSize) {
  entry.integrity.blocks.push(digest(updated.subarray(i, i + entry.integrity.blockSize)));
}
const next = Buffer.concat([makeHeader(tree), original.subarray(dataStart), updated]);
const parsed = readArchive(next);
if (!parsed.html.equals(updated) || !next.subarray(parsed.dataStart, parsed.dataStart + original.length - dataStart).equals(original.subarray(dataStart))) {
  throw new Error("Packed file verification failed");
}
const backup = archive + ".before-local-bot";
if (!fs.existsSync(backup)) fs.copyFileSync(archive, backup, fs.constants.COPYFILE_EXCL);
const staged = archive + ".local-bot.pending";
fs.writeFileSync(staged, next);
try {
  fs.renameSync(staged, archive);
} catch (error) {
  if (!["EPERM", "EBUSY", "EACCES"].includes(error.code)) throw error;
  console.error("Zalo PC đang giữ file app.asar. Thoát hẳn ứng dụng rồi chạy lại trình cài.");
  process.exit(2);
}
if (!readArchive(fs.readFileSync(archive)).html.equals(updated)) throw new Error("Installed verification failed");
console.log("Bot local installed in app.asar. Backup: " + backup);
