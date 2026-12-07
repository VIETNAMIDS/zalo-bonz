const http = require("http");
const https = require("https");
const { getProvider, listProviders, buildUpstreamRequest } = require("./r9-providers");

function createProxy({ store }) {
  let rrIndex = 0;

  function resolveTargets(requestedModel) {
    const db = store.get();
    const raw = String(requestedModel || "").trim();
    if (!raw || raw === "auto") {
      const firstCombo = db.combos && db.combos[0];
      if (firstCombo && firstCombo.targets.length) return firstCombo.targets;
    }
    const comboName = raw.startsWith("combo:") ? raw.slice(6) : raw;
    const matchedCombo = (db.combos || []).find((c) => c.name === comboName || c.id === raw);
    if (matchedCombo && matchedCombo.targets.length) return matchedCombo.targets;

    const slash = raw.indexOf("/");
    if (slash > 0) {
      const prefix = raw.slice(0, slash).toLowerCase();
      const rest = raw.slice(slash + 1);
      if (["openrouter", "gemini", "groq", "deepseek", "openai", "anthropic", "custom"].includes(prefix)) {
        return [{ provider: prefix, model: rest }];
      }
    }
    const targets = [];
    for (const acc of db.accounts) {
      if (acc.enabled === false) continue;
      const prov = getProvider(acc.provider);
      const list = acc.models && acc.models.length ? acc.models : prov.models;
      if (!raw || list.includes(raw) || db.accounts.length === 1) {
        targets.push({ provider: acc.provider, model: raw || prov.testModel || list[0] });
      }
    }
    if (targets.length) return targets;
    return [{ provider: db.accounts[0]?.provider || "openrouter", model: raw || "deepseek/deepseek-r1:free" }];
  }

  function pickAccounts(providerId) {
    const db = store.get();
    const now = Date.now();
    const pool = db.accounts.filter((a) => a.provider === providerId && a.enabled !== false);
    if (!pool.length) return [];
    const ready = pool.filter((a) => !a.cooldownUntil || a.cooldownUntil <= now);
    const ordered = ready.length ? ready : pool;
    const start = rrIndex++ % ordered.length;
    return ordered.slice(start).concat(ordered.slice(0, start));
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
      }, (res) => resolve(res));
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("Upstream timeout")));
      req.write(reqSpec.body);
      req.end();
    });
  }

  function readFullBody(res) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      res.on("error", reject);
    });
  }

  function parseDelta(format, line) {
    if (!line.startsWith("data:")) return { done: false, text: "" };
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return { done: data === "[DONE]", text: "" };
    try {
      const j = JSON.parse(data);
      if (format === "anthropic") {
        if (j.type === "content_block_delta" && j.delta && typeof j.delta.text === "string") {
          return { done: false, text: j.delta.text };
        }
        return { done: j.type === "message_stop", text: "" };
      }
      const c = j.choices && j.choices[0];
      const d = c && c.delta && typeof c.delta.content === "string" ? c.delta.content : "";
      return { done: false, text: d };
    } catch {
      return { done: false, text: "" };
    }
  }

  async function executeCompletion(body, { onDelta, rawHttpRes } = {}) {
    const db = store.get();
    db.stats.totalReq += 1;
    const t0 = Date.now();
    const targets = resolveTargets(body.model);
    let lastErr = "Chưa có tài khoản provider khả dụng";

    for (const tgt of targets) {
      const accounts = pickAccounts(tgt.provider);
      for (const acc of accounts) {
        try {
          const reqSpec = buildUpstreamRequest(acc, tgt.model, body);
          const upRes = await sendRaw(reqSpec);
          if (upRes.statusCode >= 400) {
            const errTxt = await readFullBody(upRes);
            acc.errors = (Number(acc.errors) || 0) + 1;
            acc.lastError = "HTTP " + upRes.statusCode + ": " + errTxt.slice(0, 120);
            if ([401, 402, 403, 429].includes(upRes.statusCode)) {
              acc.cooldownUntil = Date.now() + (upRes.statusCode === 429 ? 60000 : 300000);
            }
            lastErr = acc.lastError;
            store.save();
            continue;
          }

          acc.hits = (Number(acc.hits) || 0) + 1;
          acc.lastError = "";
          acc.cooldownUntil = 0;
          db.stats.okReq += 1;
          store.addLog({ status: 200, model: tgt.provider + "/" + tgt.model, provider: tgt.provider, account: acc.label, ms: Date.now() - t0 });

          if (rawHttpRes && reqSpec.format === "openai") {
            rawHttpRes.writeHead(upRes.statusCode, {
              "Content-Type": upRes.headers["content-type"] || (body.stream ? "text/event-stream" : "application/json"),
              "Cache-Control": "no-cache"
            });
            upRes.pipe(rawHttpRes);
            return { ok: true, piped: true, model: tgt.provider + "/" + tgt.model };
          }
          if (rawHttpRes && reqSpec.format === "anthropic" && body.stream) {
            rawHttpRes.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
            let abuf = "";
            await new Promise((resolve, reject) => {
              upRes.on("data", (chunk) => {
                abuf += chunk.toString("utf8");
                const alines = abuf.split(/\r?\n/);
                abuf = alines.pop() || "";
                for (const ln of alines) {
                  const p = parseDelta("anthropic", ln.trim());
                  if (p.text) {
                    const sse = { id: "rb9r", object: "chat.completion.chunk", model: tgt.provider + "/" + tgt.model, choices: [{ index: 0, delta: { content: p.text }, finish_reason: null }] };
                    rawHttpRes.write("data: " + JSON.stringify(sse) + "\n\n");
                  }
                }
              });
              upRes.on("end", () => { rawHttpRes.write("data: [DONE]\n\n"); rawHttpRes.end(); resolve(); });
              upRes.on("error", reject);
            });
            return { ok: true, piped: true, model: tgt.provider + "/" + tgt.model };
          }

          if (!body.stream) {
            const txt = await readFullBody(upRes);
            const j = JSON.parse(txt);
            const content = reqSpec.format === "anthropic"
              ? ((j.content && j.content[0] && j.content[0].text) || "")
              : ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "");
            return { ok: true, text: content, raw: j, model: tgt.provider + "/" + tgt.model, accountId: acc.id };
          }

          let buf = "";
          let fullText = "";
          await new Promise((resolve, reject) => {
            upRes.on("data", (chunk) => {
              buf += chunk.toString("utf8");
              const lines = buf.split(/\r?\n/);
              buf = lines.pop() || "";
              for (const line of lines) {
                const parsed = parseDelta(reqSpec.format, line.trim());
                if (parsed.text) {
                  fullText += parsed.text;
                  if (onDelta) onDelta(parsed.text);
                }
              }
            });
            upRes.on("end", () => {
              if (buf.trim()) {
                const p = parseDelta(reqSpec.format, buf.trim());
                if (p.text) { fullText += p.text; if (onDelta) onDelta(p.text); }
              }
              resolve();
            });
            upRes.on("error", reject);
          });
          return { ok: true, text: fullText, model: tgt.provider + "/" + tgt.model, accountId: acc.id };
        } catch (err) {
          acc.errors = (Number(acc.errors) || 0) + 1;
          acc.lastError = err && err.message ? err.message : String(err);
          lastErr = acc.lastError;
          store.save();
        }
      }
    }
    db.stats.errReq += 1;
    store.addLog({ status: 502, model: String(body.model || "auto"), provider: "router", account: "-", ms: Date.now() - t0, error: lastErr });
    throw new Error(lastErr);
  }

  async function testAccount(id) {
    const db = store.get();
    const acc = db.accounts.find((a) => a.id === id);
    if (!acc) throw new Error("Không tìm thấy tài khoản");
    const prov = getProvider(acc.provider);
    const model = (acc.models && acc.models[0]) || prov.testModel;
    if (!model) throw new Error("Provider này chưa có model kiểm tra");
    const reqSpec = buildUpstreamRequest(acc, model, {
      stream: false,
      max_tokens: 16,
      messages: [{ role: "user", content: "Reply OK" }]
    });
    const upRes = await sendRaw(reqSpec);
    const txt = await readFullBody(upRes);
    if (upRes.statusCode >= 400) {
      acc.lastError = "HTTP " + upRes.statusCode + ": " + txt.slice(0, 100);
      store.save();
      throw new Error(acc.lastError);
    }
    acc.lastError = "";
    acc.cooldownUntil = 0;
    store.save();
    return { ok: true, model };
  }

  function listAvailableModels() {
    const db = store.get();
    const items = [];
    for (const c of (db.combos || [])) {
      items.push({ id: "combo:" + c.name, name: c.label + " (Fallback)", provider: "combo" });
    }
    const seen = new Set();
    for (const acc of db.accounts) {
      if (acc.enabled === false) continue;
      const prov = getProvider(acc.provider);
      const list = acc.models && acc.models.length ? acc.models : prov.models;
      for (const m of list) {
        const key = acc.provider + "/" + m;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({ id: key, name: m, provider: acc.provider });
      }
    }
    return { models: items, providers: listProviders() };
  }

  return { executeCompletion, testAccount, listAvailableModels };
}

module.exports = { createProxy };
