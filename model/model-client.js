const http = require("http");
const https = require("https");
const { CATALOG, getProvider, toOpenRouterSlug, buildUpstreamRequest } = require("./model-providers");

function createClient({ store }) {
  let rr = 0;

  function findCatalogModel(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return CATALOG[0];
    const hit = CATALOG.find((m) => m.id === clean);
    if (hit) return hit;
    const slash = clean.indexOf("/");
    if (slash > 0) {
      const p = clean.slice(0, slash).toLowerCase();
      if (["openai", "gemini", "groq", "deepseek", "anthropic", "custom", "openrouter"].includes(p)) {
        return { id: p === "openrouter" ? clean : clean.slice(slash + 1), provider: p };
      }
    }
    return { id: clean, provider: "openrouter" };
  }

  function pickAttempts(rawModel) {
    const db = store.get();
    const enabled = db.accounts.filter((a) => a.enabled !== false);
    if (!enabled.length) return [];
    const target = findCatalogModel(rawModel);
    const direct = enabled.filter((a) => a.provider === target.provider);
    const openrouterAccs = target.provider !== "openrouter" ? enabled.filter((a) => a.provider === "openrouter") : [];
    const customAccs = target.provider !== "custom" ? enabled.filter((a) => a.provider === "custom") : [];
    const ordered = [];
    const rot = (list, modelId) => {
      if (!list.length) return;
      const start = rr++ % list.length;
      for (const a of list.slice(start).concat(list.slice(0, start))) {
        ordered.push({ account: a, modelId });
      }
    };
    rot(direct, target.id);
    if (openrouterAccs.length) rot(openrouterAccs, toOpenRouterSlug(target.provider, target.id));
    if (customAccs.length && !direct.length && !openrouterAccs.length) rot(customAccs, target.id);
    return ordered;
  }

  function sendRaw(reqSpec) {
    return new Promise((resolve, reject) => {
      const u = new URL(reqSpec.url);
      const mod = u.protocol === "http:" ? http : https;
      const req = mod.request({
        hostname: u.hostname,
        port: u.port || (u.protocol === "http:" ? 80 : 443),
        path: u.pathname + u.search,
        method: "POST",
        timeout: 45000,
        headers: Object.assign({}, reqSpec.headers, { "Content-Length": Buffer.byteLength(reqSpec.body) })
      }, resolve);
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("Quá thời gian phản hồi từ AI")));
      req.write(reqSpec.body);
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

  async function executeCompletion(body, { onDelta, rawHttpRes } = {}) {
    const db = store.get();
    db.stats.totalReq += 1;
    const t0 = Date.now();
    const attempts = pickAttempts(body.model || db.activeModel);
    if (!attempts.length) {
      db.stats.errReq += 1;
      store.save();
      throw new Error("Chưa gắn API Key nào. Hãy vào mục Gắn API nhanh để dán key.");
    }

    let lastErr = "Không kết nối được model";
    for (const att of attempts) {
      const { account, modelId } = att;
      try {
        const reqSpec = buildUpstreamRequest(account, modelId, body);
        const upRes = await sendRaw(reqSpec);
        if (upRes.statusCode >= 400) {
          const errTxt = await readBody(upRes);
          account.errors = (Number(account.errors) || 0) + 1;
          account.lastError = "HTTP " + upRes.statusCode + ": " + errTxt.slice(0, 120);
          lastErr = account.lastError;
          store.save();
          continue;
        }

        account.hits = (Number(account.hits) || 0) + 1;
        account.lastError = "";
        db.stats.okReq += 1;
        store.addLog({ status: 200, model: modelId, provider: account.provider, account: account.label, ms: Date.now() - t0 });

        if (rawHttpRes && reqSpec.format === "openai") {
          rawHttpRes.writeHead(upRes.statusCode, { "Content-Type": upRes.headers["content-type"] || (body.stream ? "text/event-stream" : "application/json"), "Cache-Control": "no-cache" });
          upRes.pipe(rawHttpRes);
          return { ok: true, piped: true, model: modelId };
        }
        if (!body.stream) {
          const txt = await readBody(upRes);
          const j = JSON.parse(txt);
          const text = reqSpec.format === "anthropic"
            ? ((j.content && j.content[0] && j.content[0].text) || "")
            : ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "");
          return { ok: true, text, raw: j, model: modelId };
        }

        let buf = "";
        let full = "";
        await new Promise((resolve, reject) => {
          upRes.on("data", (chunk) => {
            buf += chunk.toString("utf8");
            const lines = buf.split(/\r?\n/);
            buf = lines.pop() || "";
            for (const ln of lines) {
              const d = parseDelta(reqSpec.format, ln.trim());
              if (d) { full += d; if (onDelta) onDelta(d); }
            }
          });
          upRes.on("end", () => {
            if (buf.trim()) {
              const d = parseDelta(reqSpec.format, buf.trim());
              if (d) { full += d; if (onDelta) onDelta(d); }
            }
            resolve();
          });
          upRes.on("error", reject);
        });
        return { ok: true, text: full, model: modelId };
      } catch (err) {
        account.errors = (Number(account.errors) || 0) + 1;
        account.lastError = err && err.message ? err.message : String(err);
        lastErr = account.lastError;
        store.save();
      }
    }
    db.stats.errReq += 1;
    store.addLog({ status: 502, model: String(body.model || db.activeModel), provider: "api", account: "-", ms: Date.now() - t0, error: lastErr });
    throw new Error(lastErr);
  }

  async function testAccount(id) {
    const db = store.get();
    const acc = db.accounts.find((a) => a.id === id);
    if (!acc) throw new Error("Không tìm thấy API key");
    const prov = getProvider(acc.provider);
    const model = prov.testModel || "gpt-4o-mini";
    const reqSpec = buildUpstreamRequest(acc, model, { stream: false, max_tokens: 12, messages: [{ role: "user", content: "OK" }] });
    const upRes = await sendRaw(reqSpec);
    const txt = await readBody(upRes);
    if (upRes.statusCode >= 400) {
      acc.lastError = "HTTP " + upRes.statusCode + ": " + txt.slice(0, 100);
      store.save();
      throw new Error(acc.lastError);
    }
    acc.lastError = "";
    store.save();
    return { ok: true, model };
  }

  function listCatalogWithStatus() {
    const db = store.get();
    const activeProvs = new Set(db.accounts.filter((a) => a.enabled !== false).map((a) => a.provider));
    const hasOr = activeProvs.has("openrouter");
    const hasCustom = activeProvs.has("custom");
    return CATALOG.map((m) => Object.assign({}, m, {
      ready: activeProvs.has(m.provider) || (hasOr && m.provider !== "custom") || hasCustom
    }));
  }

  return { executeCompletion, testAccount, listCatalogWithStatus };
}

module.exports = { createClient };
