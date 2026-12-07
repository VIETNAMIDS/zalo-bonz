const http = require("http");
const https = require("https");
const { getPreset, buildChatRequest, buildModelsRequest } = require("./model-providers");

function createClient({ store }) {
  function httpReq({ url, method = "GET", headers = {}, body = null, timeout = 30000 }) {
    return new Promise((resolve, reject) => {
      const u = new URL(url);
      const mod = u.protocol === "http:" ? http : https;
      const reqHeaders = Object.assign({}, headers);
      if (body !== null) reqHeaders["Content-Length"] = Buffer.byteLength(body);
      const req = mod.request({
        hostname: u.hostname,
        port: u.port || (u.protocol === "http:" ? 80 : 443),
        path: u.pathname + u.search,
        method,
        timeout,
        headers: reqHeaders
      }, resolve);
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("Quá thời gian kết nối tới " + u.host)));
      if (body !== null) req.write(body);
      req.end();
    });
  }

  function readBody(res) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      res.on("error", reject);
    });
  }

  function parseDelta(format, line) {
    if (!line.startsWith("data:")) return "";
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return "";
    try {
      const j = JSON.parse(data);
      if (format === "anthropic") {
        return (j.type === "content_block_delta" && j.delta && typeof j.delta.text === "string") ? j.delta.text : "";
      }
      const c = j.choices && j.choices[0];
      return (c && c.delta && typeof c.delta.content === "string") ? c.delta.content : "";
    } catch { return ""; }
  }

  async function syncConnection(id) {
    const db = store.get();
    const conn = db.connections.find((c) => c.id === id);
    if (!conn) throw new Error("Không tìm thấy kết nối");
    const reqSpec = buildModelsRequest(conn);
    try {
      const res = await httpReq({ url: reqSpec.url, method: "GET", headers: reqSpec.headers, timeout: 12000 });
      const txt = await readBody(res);
      if (res.statusCode >= 400) {
        const msg = "HTTP " + res.statusCode + ": " + txt.slice(0, 140);
        conn.lastError = msg;
        store.save();
        throw new Error(msg);
      }
      const j = JSON.parse(txt);
      const rawList = Array.isArray(j.data) ? j.data : (Array.isArray(j.models) ? j.models : []);
      const ids = [];
      for (const item of rawList) {
        const mid = typeof item === "string" ? item : (item && (item.id || item.name));
        if (mid && !ids.includes(mid)) ids.push(String(mid));
      }
      if (ids.length) conn.models = ids;
      else if (!conn.models.length) conn.models = getPreset(conn.type).defaultModels.slice();
      conn.lastError = "";
      conn.syncedAt = Date.now();
      if (db.activeConnId === conn.id && conn.models.length && !conn.models.includes(db.activeModel)) {
        db.activeModel = conn.models[0];
      }
      store.save();
      return { ok: true, count: conn.models.length, models: conn.models };
    } catch (err) {
      conn.lastError = err && err.message ? err.message : String(err);
      store.save();
      throw err;
    }
  }

  async function runChat({ connId, model, messages, stream, max_tokens }, onDelta) {
    const db = store.get();
    const conn = db.connections.find((c) => c.id === (connId || db.activeConnId)) || db.connections[0];
    if (!conn) throw new Error("Chưa có kết nối AI nào. Hãy vào /tainguyen để gắn xKiro, 9Router hoặc API Key.");
    const modelId = String(model || db.activeModel || (conn.models && conn.models[0]) || "").trim();
    if (!modelId) throw new Error("Chưa chọn Model để chat");

    db.stats.totalReq += 1;
    try {
      const reqSpec = buildChatRequest(conn, modelId, { stream: stream !== false, max_tokens, messages });
      const res = await httpReq({ url: reqSpec.url, method: "POST", headers: reqSpec.headers, body: reqSpec.body, timeout: 60000 });
      if (res.statusCode >= 400) {
        const errTxt = await readBody(res);
        throw new Error("HTTP " + res.statusCode + ": " + errTxt.slice(0, 160));
      }
      if (stream === false) {
        const j = JSON.parse(await readBody(res));
        const text = reqSpec.format === "anthropic"
          ? ((j.content && j.content[0] && j.content[0].text) || "")
          : ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "");
        conn.hits += 1; conn.lastError = ""; db.stats.okReq += 1; store.save();
        return { ok: true, text, model: modelId, connName: conn.name };
      }

      let buf = "";
      let full = "";
      await new Promise((resolve, reject) => {
        res.on("data", (chunk) => {
          buf += chunk.toString("utf8");
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() || "";
          for (const ln of lines) {
            const d = parseDelta(reqSpec.format, ln.trim());
            if (d) { full += d; if (onDelta) onDelta(d); }
          }
        });
        res.on("end", () => {
          if (buf.trim()) {
            const d = parseDelta(reqSpec.format, buf.trim());
            if (d) { full += d; if (onDelta) onDelta(d); }
          }
          resolve();
        });
        res.on("error", reject);
      });
      conn.hits += 1; conn.lastError = ""; db.stats.okReq += 1; store.save();
      return { ok: true, text: full, model: modelId, connName: conn.name };
    } catch (err) {
      conn.errors += 1;
      conn.lastError = err && err.message ? err.message : String(err);
      db.stats.errReq += 1;
      store.save();
      throw err;
    }
  }

  return { syncConnection, runChat };
}

module.exports = { createClient };
