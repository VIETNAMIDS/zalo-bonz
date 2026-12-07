const { createStore } = require("./model-store");
const { createClient } = require("./model-client");
const { listPresets } = require("./model-providers");

function createModelEngine({ dataDir }) {
  const store = createStore(dataDir);
  const client = createClient({ store });

  function getState() {
    const db = store.get();
    const conns = store.sanitizeConnections();
    const activeConn = conns.find((c) => c.id === db.activeConnId) || conns[0] || null;
    return {
      ok: true,
      activated: !!db.activated,
      activeConnId: activeConn ? activeConn.id : "",
      activeModel: db.activeModel || (activeConn && activeConn.models[0]) || "",
      connections: conns,
      presets: listPresets(),
      stats: db.stats
    };
  }

  async function start() {
    const db = store.get();
    db.activated = true;
    store.save();
    return getState();
  }

  async function stop() {
    return getState();
  }

  return {
    getState,
    start,
    stop,
    setActive: (opts) => { store.setActive(opts); return getState(); },
    saveConnection: (conn) => {
      const rec = store.upsertConnection(conn);
      store.setActive({ connId: rec.id });
      return { savedId: rec.id, state: getState() };
    },
    removeConnection: (id) => { store.removeConnection(id); return getState(); },
    syncConnection: (id) => client.syncConnection(id),
    runChat: (payload, onDelta) => client.runChat(payload || {}, onDelta),
    cancelChat: (reqId) => client.cancelChat(reqId)
  };
}

module.exports = { createModelEngine };
