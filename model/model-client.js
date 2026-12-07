const http = require("http");
const https = require("https");
const { getPreset, buildChatRequest, buildModelsRequest } = require("./model-providers");

function createClient({ store }) {
  const activeReqs = new Map();

  function parseModelItem(item, connType) {
    if (typeof item === "string") {
      const id = item.trim();
      const free = id.endsWith(":free") || connType === "gemini";
      const vision = /(gpt-4o|gpt-4\.1|gpt-[56]|o[134]|claude|gemini|omni|vision|vl)/i.test(id);
      return { id, name: id, tier: free ? "free" : "paid", vision };
    }
    const id = String((item && (item.id || item.name)) || "").trim();
    if (!id) return null;
    const pr = item.pricing;
    const isZeroPrice = pr && Number(pr.input) === 0 && Number(pr.output) === 0;
    const free = item.access_tier === "free" || item.free === true || item.is_free === true || isZeroPrice || id.endsWith(":free") || connType === "gemini";
    const visCap = item.capabilities && typeof item.capabilities.vision === "boolean"
      ? item.capabilities.vision
      : /(gpt-4o|gpt-4\.1|gpt-[56]|o[134]|claude|gemini|omni|vision|vl)/i.test(id);
    return {
      id,
      name: String(item.display_name || item.name || id),
      tier: free ? "free" : "paid",
      vision: !!visCap
    };
  }

  function sortMeta(list) {
    return list.slice().sort((a, b) => {
      if (a.tier !== b.tier) return a.tier === "free" ? -1 : 1;
      if (a.vision !== b.vision) return a.vision ? -1 : 1;
      return a.id.localeCompare(b.id);
    });
  }

  function httpReq({ url, method = "GET", headers = {}, body = null, timeout = 25000, reqId = "" }) {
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
      if (reqId) activeReqs.set(reqId, req);
      req.on("error", (err) => {
        if (reqId) activeReqs.delete(reqId);
        reject(err);
      });
      req.on("timeout", () => req.destroy(new Error("Quá thời gian phản hồi từ " + u.host)));
      if (body !== null) req.write(body);
      req.end();
    });
  }

  function cancelChat(reqId) {
    const req = activeReqs.get(reqId);
    if (!req) return { ok: true };
    activeReqs.delete(reqId);
    try { req.destroy(new Error("USER_CANCELLED")); } catch {}
    return { ok: true };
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
    if (!line.startsWith("data:")) return { text: "", err: "" };
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return { text: "", err: "" };
    try {
      const j = JSON.parse(data);
      if (j && j.error && j.error.message) return { text: "", err: String(j.error.message) };
      if (format === "anthropic") {
        if (j.type === "content_block_delta" && j.delta && typeof j.delta.text === "string") {
          return { text: j.delta.text, err: "" };
        }
        return { text: "", err: "" };
      }
      const c = j.choices && j.choices[0];
      const d = (c && c.delta && typeof c.delta.content === "string" && c.delta.content)
        || (c && c.message && typeof c.message.content === "string" && c.message.content)
        || "";
      return { text: d, err: "" };
    } catch { return { text: "", err: "" }; }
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
        conn.lastError = msg; store.save(); throw new Error(msg);
      }
      const j = JSON.parse(txt);
      const rawList = Array.isArray(j.data) ? j.data : (Array.isArray(j.models) ? j.models : []);
      const seen = new Set();
      const metaList = [];
      for (const item of rawList) {
        const meta = parseModelItem(item, conn.type);
        if (meta && !seen.has(meta.id)) { seen.add(meta.id); metaList.push(meta); }
      }
      if (metaList.length) {
        conn.modelMeta = sortMeta(metaList);
        conn.models = conn.modelMeta.map((m) => m.id);
      } else if (!conn.models.length) {
        const defs = getPreset(conn.type).defaultModels;
        conn.modelMeta = defs.map((d) => parseModelItem(d, conn.type));
        conn.models = defs.slice();
      }
      conn.lastError = "";
      conn.syncedAt = Date.now();
      if (db.activeConnId === conn.id && conn.models.length && (!db.activeModel || !conn.models.includes(db.activeModel))) {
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

  async function runChat({ reqId = "", connId, model, messages, stream, max_tokens }, onDelta) {
    const db = store.get();
    const conn = db.connections.find((c) => c.id === (connId || db.activeConnId)) || db.connections[0];
    if (!conn) throw new Error("Chưa có kết nối AI nào. Hãy vào /tainguyen để gắn xKiro, 9Router hoặc API Key.");
    const modelId = String(model || db.activeModel || (conn.models && conn.models[0]) || "").trim();
    if (!modelId) throw new Error("Chưa chọn Model để chat");

    db.stats.totalReq += 1;
    try {
      const reqSpec = buildChatRequest(conn, modelId, { stream: stream !== false, max_tokens, messages });
      const res = await httpReq({ url: reqSpec.url, method: "POST", headers: reqSpec.headers, body: reqSpec.body, timeout: 30000, reqId });
      if (res.statusCode >= 400) {
        const errTxt = await readBody(res);
        throw new Error("HTTP " + res.statusCode + ": " + errTxt.slice(0, 180));
      }
      const ctype = String(res.headers["content-type"] || "");
      if (stream === false || ctype.includes("application/json")) {
        const j = JSON.parse(await readBody(res));
        if (j && j.error && j.error.message) throw new Error(String(j.error.message));
        const text = reqSpec.format === "anthropic"
          ? ((j.content && j.content[0] && j.content[0].text) || "")
          : ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "");
        if (onDelta && text) onDelta(text);
        conn.hits += 1; conn.lastError = ""; db.stats.okReq += 1; store.save();
        return { ok: true, text, model: modelId, connName: conn.name };
      }

      let buf = "";
      let full = "";
      let streamErr = "";
      await new Promise((resolve, reject) => {
        let done = false;
        let idle = null;
        const finish = (err) => {
          if (done) return;
          done = true;
          clearTimeout(idle);
          if (reqId) activeReqs.delete(reqId);
          if (err && err.message === "USER_CANCELLED") return resolve();
          if (err && full.length > 0) return resolve();
          if (err) return reject(err);
          resolve();
        };
        const bumpIdle = () => {
          clearTimeout(idle);
          idle = setTimeout(() => {
            try { res.destroy(); } catch {}
            finish(new Error("Mất phản hồi từ model (quá 25s không có dữ liệu)"));
          }, 25000);
        };
        bumpIdle();

        res.on("data", (chunk) => {
          bumpIdle();
          buf += chunk.toString("utf8");
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() || "";
          for (const ln of lines) {
            const p = parseDelta(reqSpec.format, ln.trim());
            if (p.err) streamErr = p.err;
            if (p.text) { full += p.text; if (onDelta) onDelta(p.text); }
          }
        });
        res.on("end", () => {
          if (buf.trim()) {
            const p = parseDelta(reqSpec.format, buf.trim());
            if (p.err) streamErr = p.err;
            if (p.text) { full += p.text; if (onDelta) onDelta(p.text); }
          }
          finish(streamErr && !full ? new Error(streamErr) : null);
        });
        res.on("aborted", () => finish(new Error("Kết nối bị ngắt giữa chừng (aborted)")));
        res.on("close", () => finish(null));
        res.on("error", finish);
      });
      conn.hits += 1; conn.lastError = ""; db.stats.okReq += 1; store.save();
      return { ok: true, text: full, model: modelId, connName: conn.name };
    } catch (err) {
      if (reqId) activeReqs.delete(reqId);
      conn.errors += 1;
      conn.lastError = err && err.message ? err.message : String(err);
      db.stats.errReq += 1;
      store.save();
      throw err;
    }
  }

  return { syncConnection, runChat, cancelChat };
}

module.exports = { createClient };
