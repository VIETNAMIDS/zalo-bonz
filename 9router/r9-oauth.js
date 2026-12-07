const http = require("http");
const https = require("https");
const crypto = require("crypto");

function base64Url(buf) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function postJson(urlStr, payload) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const data = JSON.stringify(payload);
    const req = https.request({
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: "POST",
      timeout: 20000,
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
        "User-Agent": "ruaxbonz-9router"
      }
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        try {
          const json = JSON.parse(text);
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(json);
          else reject(new Error(json.error?.message || json.error || ("HTTP " + res.statusCode)));
        } catch {
          reject(new Error("HTTP " + res.statusCode + ": " + text.slice(0, 120)));
        }
      });
    });
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("Quá thời gian kết nối OpenRouter")));
    req.write(data);
    req.end();
  });
}

function createOAuthManager({ store, openExternal, emit }) {
  let activeSession = null;

  function cancel() {
    if (!activeSession) return { ok: true };
    try { clearTimeout(activeSession.timer); } catch {}
    try { activeSession.server.close(); } catch {}
    activeSession = null;
    emit("rb-r9-oauth", { status: "cancelled" });
    return { ok: true };
  }

  function startOpenRouter({ label } = {}) {
    cancel();
    return new Promise((resolve, reject) => {
      const verifier = base64Url(crypto.randomBytes(32));
      const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
      const server = http.createServer(async (req, res) => {
        try {
          const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
          if (reqUrl.pathname !== "/callback") {
            res.writeHead(404); res.end("Not found"); return;
          }
          const code = reqUrl.searchParams.get("code");
          const errMsg = reqUrl.searchParams.get("error");
          if (errMsg || !code) {
            res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
            res.end("<html><body style='font-family:sans-serif;background:#0b1120;color:#fca5a5;padding:40px;text-align:center'><h2>Đăng nhập bị huỷ</h2><p>Bạn có thể đóng tab này và quay lại Zalo.</p></body></html>");
            emit("rb-r9-oauth", { status: "error", error: errMsg || "Không nhận được mã code" });
            cancel();
            return;
          }
          const exchanged = await postJson("https://openrouter.ai/api/v1/auth/keys", {
            code,
            code_verifier: verifier,
            code_challenge_method: "S256"
          });
          const key = exchanged && (exchanged.key || exchanged.api_key);
          if (!key) throw new Error("OpenRouter không trả về API key");
          const acc = store.upsertAccount({
            provider: "openrouter",
            label: label || ("OpenRouter OAuth " + new Date().toLocaleTimeString("vi-VN")),
            authType: "oauth",
            secret: key,
            enabled: true,
            lastError: "",
            cooldownUntil: 0
          });
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<html><body style='font-family:sans-serif;background:#0b1120;color:#86efac;padding:40px;text-align:center'><h2>Đăng nhập OpenRouter thành công!</h2><p>Đã lưu tài khoản vào ruaxbonz 9Router. Bạn có thể đóng tab này và quay lại Zalo.</p></body></html>");
          emit("rb-r9-oauth", { status: "success", accountId: acc.id, provider: "openrouter" });
          cancel();
        } catch (err) {
          res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<html><body style='font-family:sans-serif;background:#0b1120;color:#fca5a5;padding:40px;text-align:center'><h2>Lỗi đổi token</h2><p>" + String(err.message || err) + "</p></body></html>");
          emit("rb-r9-oauth", { status: "error", error: err && err.message ? err.message : String(err) });
          cancel();
        }
      });

      server.on("error", (err) => reject(err));
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        const cbUrl = `http://127.0.0.1:${addr.port}/callback`;
        const authUrl = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(cbUrl)}&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=S256`;
        const timer = setTimeout(() => {
          emit("rb-r9-oauth", { status: "error", error: "Hết thời gian chờ đăng nhập (3 phút)" });
          cancel();
        }, 180000);
        activeSession = { server, timer, authUrl };
        try { openExternal(authUrl); } catch {}
        emit("rb-r9-oauth", { status: "pending", authUrl });
        resolve({ ok: true, authUrl });
      });
    });
  }

  return {
    startOpenRouter,
    cancel,
    isPending: () => !!activeSession
  };
}

module.exports = { createOAuthManager };
