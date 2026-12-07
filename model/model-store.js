const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { getPreset } = require("./model-providers");

function createStore(dataDir) {
  const dbPath = path.join(dataDir, "db.json");
  let state = null;

  function defaultState() {
    return {
      activated: false,
      activeConnId: "",
      activeModel: "",
      connections: [],
      stats: { totalReq: 0, okReq: 0, errReq: 0 }
    };
  }

  function ensureLoaded() {
    if (state) return state;
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch {}
    let loaded = null;
    try { if (fs.existsSync(dbPath)) loaded = JSON.parse(fs.readFileSync(dbPath, "utf8")); } catch {}
    const def = defaultState();
    state = Object.assign(def, loaded || {});
    if (!Array.isArray(state.connections)) {
      state.connections = [];
      if (Array.isArray(state.accounts)) {
        for (const a of state.accounts) {
          if (!a || !a.secret) continue;
          const p = getPreset(a.provider);
          state.connections.push({
            id: a.id || ("conn-" + crypto.randomBytes(4).toString("hex")),
            type: p.id,
            name: a.label || p.name,
            baseUrl: a.baseUrl || p.baseUrl,
            format: p.format,
            secret: a.secret,
            models: p.defaultModels.slice(),
            hits: Number(a.hits) || 0,
            errors: Number(a.errors) || 0,
            lastError: a.lastError || "",
            syncedAt: 0
          });
        }
        delete state.accounts;
      }
    }
    if (!state.stats) state.stats = { totalReq: 0, okReq: 0, errReq: 0 };
    if (!state.activeConnId && state.connections[0]) state.activeConnId = state.connections[0].id;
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
    if (!str) return "Không cần Key";
    if (str.length <= 10) return "••••";
    return str.slice(0, 6) + "••••" + str.slice(-4);
  }

  function sanitizeConnections() {
    ensureLoaded();
    return state.connections.map((c) => ({
      id: c.id,
      type: c.type || "custom",
      name: c.name || "Kết nối AI",
      baseUrl: c.baseUrl || "",
      format: c.format || "openai",
      secretMasked: maskSecret(c.secret),
      hasSecret: !!c.secret,
      models: Array.isArray(c.models) ? c.models : [],
      modelMeta: Array.isArray(c.modelMeta) ? c.modelMeta : [],
      hits: Number(c.hits) || 0,
      errors: Number(c.errors) || 0,
      lastError: c.lastError || "",
      syncedAt: Number(c.syncedAt) || 0
    }));
  }

  function upsertConnection(input) {
    ensureLoaded();
    const id = input.id || ("conn-" + crypto.randomBytes(4).toString("hex"));
    const idx = state.connections.findIndex((c) => c.id === id);
    const prev = idx >= 0 ? state.connections[idx] : {};
    const type = String(input.type || prev.type || "custom").trim().toLowerCase();
    const preset = getPreset(type);
    const baseUrl = String(input.baseUrl !== undefined ? input.baseUrl : (prev.baseUrl || preset.baseUrl || "")).trim().replace(/\/+$/, "");
    if (!baseUrl) throw new Error("Hãy nhập Base URL của nền tảng");
    const secret = String(input.secret !== undefined ? input.secret : (prev.secret || "")).trim();
    if (preset.needKey && !secret) throw new Error("Hãy dán API Key cho " + preset.name);

    const rec = {
      id,
      type,
      name: String(input.name || prev.name || preset.name).trim(),
      baseUrl,
      format: String(input.format || prev.format || preset.format || "openai"),
      secret,
      models: Array.isArray(input.models) && input.models.length ? input.models : (prev.models && prev.models.length ? prev.models : preset.defaultModels.slice()),
      modelMeta: Array.isArray(input.modelMeta) && input.modelMeta.length ? input.modelMeta : (prev.modelMeta || []),
      hits: Number(prev.hits) || 0,
      errors: Number(prev.errors) || 0,
      lastError: input.lastError !== undefined ? String(input.lastError) : (prev.lastError || ""),
      syncedAt: input.syncedAt !== undefined ? Number(input.syncedAt) : (Number(prev.syncedAt) || 0)
    };
    if (idx >= 0) state.connections[idx] = rec;
    else state.connections.push(rec);
    if (!state.activeConnId) state.activeConnId = rec.id;
    if (!state.activeModel && rec.models[0]) state.activeModel = rec.models[0];
    save();
    return rec;
  }

  function removeConnection(id) {
    ensureLoaded();
    state.connections = state.connections.filter((c) => c.id !== id);
    if (state.activeConnId === id) {
      state.activeConnId = state.connections[0] ? state.connections[0].id : "";
      state.activeModel = state.connections[0] && state.connections[0].models[0] ? state.connections[0].models[0] : "";
    }
    save();
  }

  function setActive({ connId, model } = {}) {
    ensureLoaded();
    if (connId && state.connections.some((c) => c.id === connId)) {
      state.activeConnId = connId;
      const c = state.connections.find((x) => x.id === connId);
      if (!model && c && c.models.length && !c.models.includes(state.activeModel)) {
        state.activeModel = c.models[0];
      }
    }
    if (typeof model === "string" && model.trim()) state.activeModel = model.trim();
    save();
  }

  return { dbPath, get: ensureLoaded, save, sanitizeConnections, upsertConnection, removeConnection, setActive };
}

module.exports = { createStore };
