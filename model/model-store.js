const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function createStore(dataDir) {
  const dbPath = path.join(dataDir, "db.json");
  let state = null;

  function genKey() {
    return "rbai-" + crypto.randomBytes(16).toString("hex");
  }

  function defaultState() {
    return {
      activated: false,
      autoStart: true,
      port: 20128,
      localApiKey: genKey(),
      requireAuth: false,
      activeModel: "deepseek/deepseek-r1:free",
      accounts: [],
      stats: { totalReq: 0, okReq: 0, errReq: 0 },
      logs: []
    };
  }

  function ensureLoaded() {
    if (state) return state;
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch {}
    let loaded = null;
    try { if (fs.existsSync(dbPath)) loaded = JSON.parse(fs.readFileSync(dbPath, "utf8")); } catch {}
    const def = defaultState();
    state = Object.assign(def, loaded || {});
    if (!Array.isArray(state.accounts)) state.accounts = [];
    if (!Array.isArray(state.logs)) state.logs = [];
    if (!state.localApiKey) state.localApiKey = genKey();
    if (!state.stats) state.stats = { totalReq: 0, okReq: 0, errReq: 0 };
    return state;
  }

  function save() {
    ensureLoaded();
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch {}
    const tmp = dbPath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tmp, dbPath);
  }

  function maskSecret(s) {
    const str = String(s || "");
    if (str.length <= 10) return str ? "••••" : "";
    return str.slice(0, 6) + "••••" + str.slice(-4);
  }

  function sanitizeAccounts() {
    ensureLoaded();
    return state.accounts.map((a) => ({
      id: a.id,
      provider: a.provider,
      label: a.label,
      baseUrl: a.baseUrl || "",
      enabled: a.enabled !== false,
      hits: Number(a.hits) || 0,
      errors: Number(a.errors) || 0,
      lastError: a.lastError || "",
      secretMasked: maskSecret(a.secret),
      createdAt: a.createdAt || 0
    }));
  }

  function upsertAccount(input) {
    ensureLoaded();
    const id = input.id || ("api-" + crypto.randomBytes(5).toString("hex"));
    const idx = state.accounts.findIndex((a) => a.id === id);
    const prev = idx >= 0 ? state.accounts[idx] : {};
    const rec = {
      id,
      provider: String(input.provider || prev.provider || "openrouter").trim().toLowerCase(),
      label: String(input.label || prev.label || (input.provider || "API Key")).trim(),
      secret: String(input.secret !== undefined ? input.secret : (prev.secret || "")).trim(),
      baseUrl: String(input.baseUrl !== undefined ? input.baseUrl : (prev.baseUrl || "")).trim(),
      enabled: input.enabled !== undefined ? !!input.enabled : (prev.enabled !== false),
      hits: Number(prev.hits) || 0,
      errors: Number(prev.errors) || 0,
      lastError: input.lastError !== undefined ? String(input.lastError) : (prev.lastError || ""),
      createdAt: prev.createdAt || Date.now()
    };
    if (!rec.secret) throw new Error("Thiếu API key");
    if (idx >= 0) state.accounts[idx] = rec;
    else state.accounts.push(rec);
    save();
    return rec;
  }

  function removeAccount(id) {
    ensureLoaded();
    const before = state.accounts.length;
    state.accounts = state.accounts.filter((a) => a.id !== id);
    if (state.accounts.length !== before) save();
    return state.accounts.length !== before;
  }

  function addLog(entry) {
    ensureLoaded();
    state.logs.unshift(Object.assign({ ts: Date.now() }, entry));
    if (state.logs.length > 40) state.logs.length = 40;
    save();
  }

  return {
    dbPath,
    get: ensureLoaded,
    save,
    regenKey: () => { ensureLoaded(); state.localApiKey = genKey(); save(); return state.localApiKey; },
    sanitizeAccounts,
    upsertAccount,
    removeAccount,
    addLog,
    clearLogs: () => { ensureLoaded(); state.logs = []; save(); }
  };
}

module.exports = { createStore };
