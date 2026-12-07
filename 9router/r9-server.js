const http = require("http");

function createServer({ store, proxy }) {
  let server = null;
  let runningPort = 0;

  function sendJson(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
    });
    res.end(body);
  }

  function readReqJson(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on("data", (c) => {
        total += c.length;
        if (total > 8 * 1024 * 1024) { req.destroy(); return reject(new Error("Payload quá lớn")); }
        chunks.push(c);
      });
      req.on("end", () => {
        try {
          resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
        } catch {
          reject(new Error("JSON không hợp lệ"));
        }
      });
      req.on("error", reject);
    });
  }

  function isAuthorized(req) {
    const db = store.get();
    if (!db.requireAuth) return true;
    const auth = String(req.headers.authorization || "");
    const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    const xkey = String(req.headers["x-api-key"] || "").trim();
    return bearer === db.localApiKey || xkey === db.localApiKey;
  }

  function start() {
    if (server) return Promise.resolve({ ok: true, port: runningPort });
    const port = Number(store.get().port) || 20128;
    return new Promise((resolve, reject) => {
      const srv = http.createServer(async (req, res) => {
        if (req.method === "OPTIONS") return sendJson(res, 200, { ok: true });
        const pathname = String(req.url || "/").split("?")[0];
        if (pathname === "/health" || pathname === "/") {
          return sendJson(res, 200, { ok: true, service: "ruaxbonz-9router", port: runningPort });
        }
        if (!isAuthorized(req)) return sendJson(res, 401, { error: { message: "Invalid API key" } });

        if (pathname === "/v1/models" && req.method === "GET") {
          const { models } = proxy.listAvailableModels();
          return sendJson(res, 200, {
            object: "list",
            data: models.map((m) => ({ id: m.id, object: "model", owned_by: m.provider }))
          });
        }

        if ((pathname === "/v1/chat/completions" || pathname === "/v1/messages") && req.method === "POST") {
          try {
            const body = await readReqJson(req);
            if (body.stream) {
              res.setHeader("Access-Control-Allow-Origin", "*");
              const out = await proxy.executeCompletion(body, {
                rawHttpRes: pathname === "/v1/chat/completions" ? res : null,
                onDelta: pathname === "/v1/messages" ? null : undefined
              });
              if (!out.piped) {
                return sendJson(res, 200, { id: "rb9r", model: out.model, choices: [{ message: { role: "assistant", content: out.text } }] });
              }
              return;
            }
            const out = await proxy.executeCompletion(body);
            if (out.raw) return sendJson(res, 200, out.raw);
            return sendJson(res, 200, {
              id: "rb9r-" + Date.now(),
              object: "chat.completion",
              model: out.model,
              choices: [{ index: 0, message: { role: "assistant", content: out.text }, finish_reason: "stop" }]
            });
          } catch (err) {
            return sendJson(res, 502, { error: { message: err && err.message ? err.message : String(err) } });
          }
        }
        return sendJson(res, 404, { error: { message: "Not found" } });
      });

      srv.on("error", (err) => {
        if (!server) reject(err);
      });
      srv.listen(port, "127.0.0.1", () => {
        server = srv;
        runningPort = port;
        resolve({ ok: true, port });
      });
    });
  }

  function stop() {
    if (!server) return Promise.resolve({ ok: true });
    const s = server;
    server = null;
    runningPort = 0;
    return new Promise((resolve) => s.close(() => resolve({ ok: true })));
  }

  return {
    start,
    stop,
    isRunning: () => !!server,
    getPort: () => runningPort
  };
}

module.exports = { createServer };
