const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = 3460;
const host = "127.0.0.1:" + port;
const upstream = "http://127.0.0.1:3456";
const file = path.join(__dirname, "settings.json");
const page = fs.readFileSync(path.join(__dirname, "index.html"));
const messages = {
  vi: ["Chọn ngôn ngữ của bot", "Đã chuyển sang tiếng Việt."],
  en: ["Choose the bot language", "Bot language set to English."],
};
const settings = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8"))
  : { enabled: false, language: "vi", users: {} };
const users = new Map(Object.entries(settings.users));
const seen = new Map();
let epoch = Date.now();
let generation = 0;
let status = settings.enabled ? "connecting" : "off";

function save() {
  fs.writeFileSync(file + ".tmp", JSON.stringify({ ...settings, users: Object.fromEntries(users) }, null, 2));
  fs.renameSync(file + ".tmp", file);
}

async function call(route, body) {
  const response = await fetch(upstream + route, {
    signal: AbortSignal.timeout(6000),
    ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await response.json();
  if (!response.ok || result.ok === false) throw new Error("API request failed");
  return result;
}

async function poll() {
  const run = generation;
  try {
    if (!settings.enabled) return;
    const snapshot = await call("/api/messages");
    if (run !== generation) return;
    status = snapshot.connected === false ? "connecting" : "ready";
    if (status !== "ready") return;
    const now = Date.now();
    for (const [key, expiry] of seen) if (expiry <= now) seen.delete(key);
    for (const thread of snapshot.conversations || []) {
      if (thread.isGroup || !thread.threadId) continue;
      const id = String(thread.threadId);
      for (const msg of snapshot.messagesByThread?.[id] || []) {
        if (run !== generation) return;
        const time = Number(msg.ts);
        if (msg.isSelf || msg.media || String(msg.uidFrom) !== id || !msg.msgId ||
            !Number.isFinite(time) || time < Math.max(epoch, now - 60_000) || time > now + 15_000) continue;
        const match = /^\/(?:menu|start|lang(?:\s+(vi|en))?)$/i.exec(String(msg.text || "").trim());
        const key = id + ":" + msg.msgId;
        if (!match || seen.has(key)) continue;
        const language = match[1]?.toLowerCase();
        if (language && users.get(id) !== language) {
          const previous = users.get(id);
          users.set(id, language);
          try { save(); } catch (error) {
            if (previous) users.set(id, previous);
            else users.delete(id);
            throw error;
          }
        }
        seen.set(key, now + 90_000);
        const copy = messages[users.get(id) || settings.language];
        const text = language ? copy[1] : copy[0] + "\nTiếng Việt: /lang vi\nEnglish: /lang en";
        try { await call("/api/messages/send", { threadId: id, isGroup: false, text }); }
        catch { console.error("Một phản hồi của bot gửi thất bại."); }
      }
    }
  } catch {
    if (run === generation) status = "offline";
  } finally {
    setTimeout(poll, 1800);
  }
}

function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
const publicState = () => ({ enabled: settings.enabled, language: settings.language, status });

http.createServer(async (req, res) => {
  if (req.headers.host !== host) return json(res, 403, {});
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(page);
  }
  if (req.method === "GET" && req.url === "/dashboard.js") {
    res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(fs.readFileSync(path.join(__dirname, "dashboard.js")));
  }
  if (req.url !== "/settings") return json(res, 404, {});
  if (req.method === "GET") return json(res, 200, publicState());
  if (req.method !== "POST" || req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json") return json(res, 403, {});
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 512) return json(res, 413, {});
    }
    const change = JSON.parse(raw);
    if (!change || (change.enabled === undefined && change.language === undefined) ||
        (change.enabled !== undefined && typeof change.enabled !== "boolean") ||
        (change.language !== undefined && !["vi", "en"].includes(change.language))) return json(res, 400, {});
    const { enabled, language } = settings;
    settings.enabled = change.enabled ?? enabled;
    settings.language = change.language ?? language;
    try { save(); } catch (error) { Object.assign(settings, { enabled, language }); throw error; }
    if (settings.enabled !== enabled) {
      generation++;
      epoch = Date.now();
      status = settings.enabled ? "connecting" : "off";
    }
    return json(res, 200, publicState());
  } catch (error) {
    return json(res, error instanceof SyntaxError ? 400 : 500, {});
  }
}).listen(port, "127.0.0.1", () => {
  console.log("ruaxbonz Bot: http://" + host);
  poll();
});
