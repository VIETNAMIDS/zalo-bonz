const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function createStore(dataDir) {
  const dbPath = path.join(dataDir, "db.json");
  let state = null;

  function genKey() {
    return "rb9r-" + crypto.randomBytes(18).toString("hex");
  }

  function defaultState() {
    return {
      activated: false,
      autoStart: true,
      port: 20128,
      localApiKey: genKey(),
      requireAuth: false,
      activeTarget: "",
      accounts: [],
      combos: [
        {
          id: "combo-free",
          name: "combo-free",
          label: "Auto Free & Dự phòng",
          targets: [
            { provider: "openrouter", model: "deepseek/deepseek-r1:free" },
            { provider: "openrouter", model: "meta-llama/llama-3.3-70b-instruct:free" },
            { provider: "gemini", model: "gemini-2.5-flash" },
            { provider: "groq", model: "llama-3.3-70b-versatile" }
          ]
        }
      ],
      stats: { totalReq: 0, okReq: 0, errReq: 0 },
      logs: []
    };
  }

  function ensureLoaded() {
    if (state) return state;
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch {}
    let loaded = null;
    try {
      if (fs.existsSync(dbPath)) loaded = JSON.parse(fs.readFileSync(dbPath, "utf8"));
    } catch {}
    const def = defaultState();
    state = Object.assign(def, loaded || {});
    if (!Array.isArray(state.accounts)) state.accounts = [];
    if (!Array.isArray(state.combos) || !state.combos.length) state.combos = def.combos;
    if (!state.localApiKey) state.localApiKey = genKey();
    if (!state.stats) state.stats = { totalReq: 0, okReq: 0, errReq: 0 };
    if (!Array.isArray(state.logs)) state.logs = [];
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
      authType: a.authType || "apikey",
      baseUrl: a.baseUrl || "",
      models: Array.isArray(a.models) ? a.models : [],
      enabled: a.enabled !== false,
      hits: Number(a.hits) || 0,
      errors: Number(a.errors) || 0,
      cooldownUntil: Number(a.cooldownUntil) || 0,
      lastError: a.lastError || "",
      secretMasked: maskSecret(a.secret),
      createdAt: a.createdAt || 0
    }));
  }

  function upsertAccount(input) {
    ensureLoaded();
    const id = input.id || ("acc-" + crypto.randomBytes(5).toString("hex"));
    const idx = state.accounts.findIndex((a) => a.id === id);
    const prev = idx >= 0 ? state.accounts[idx] : {};
    const rec = {
      id,
      provider: String(input.provider || prev.provider || "openrouter").trim(),
      label: String(input.label || prev.label || input.provider || "Tài khoản").trim(),
      authType: String(input.authType || prev.authType || "apikey"),
      secret: String(input.secret !== undefined ? input.secret : (prev.secret || "")).trim(),
      baseUrl: String(input.baseUrl !== undefined ? input.baseUrl : (prev.baseUrl || "")).trim(),
      models: Array.isArray(input.models) ? input.models : (prev.models || []),
      enabled: input.enabled !== undefined ? !!input.enabled : (prev.enabled !== false),
      hits: Number(prev.hits) || 0,
      errors: Number(prev.errors) || 0,
      cooldownUntil: Number(input.cooldownUntil !== undefined ? input.cooldownUntil : (prev.cooldownUntil || 0)),
      lastError: input.lastError !== undefined ? String(input.lastError) : (prev.lastError || ""),
      createdAt: prev.createdAt || Date.now()
    };
    if (!rec.secret) throw new Error("Thiếu API key / token");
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

  function saveCombo(combo) {
    ensureLoaded();
    const name = String(combo.name || "").trim().replace(/[^a-zA-Z0-9_-]/g, "-");
    if (!name) throw new Error("Tên combo không hợp lệ");
    const id = combo.id || ("combo-" + name.toLowerCase());
    const rec = {
      id,
      name,
      label: String(combo.label || name),
      targets: Array.isArray(combo.targets) ? combo.targets.filter((t) => t && t.provider && t.model) : []
    };
    const idx = state.combos.findIndex((c) => c.id === id || c.name === name);
    if (idx >= 0) state.combos[idx] = rec;
    else state.combos.push(rec);
    save();
    return rec;
  }

  function removeCombo(id) {
    ensureLoaded();
    state.combos = state.combos.filter((c) => c.id !== id);
    save();
  }

  function addLog(entry) {
    ensureLoaded();
    state.logs.unshift(Object.assign({ ts: Date.now() }, entry));
    if (state.logs.length > 40) state.logs.length = 40;
    save();
  }

  function clearLogs() {
    ensureLoaded();
    state.logs = [];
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
    saveCombo,
    removeCombo,
    addLog,
    clearLogs
  };
}

module.exports = { createStore };
