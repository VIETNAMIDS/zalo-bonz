const { createStore } = require("./model-store");
const { createClient } = require("./model-client");
const { createServer } = require("./model-server");
const { listProviders } = require("./model-providers");

function createModelEngine({ dataDir }) {
  const store = createStore(dataDir);
  const client = createClient({ store });
  const server = createServer({ store, client });

  function getState() {
    const db = store.get();
    const models = client.listCatalogWithStatus();
    return {
      ok: true,
      activated: !!db.activated,
      autoStart: db.autoStart !== false,
      running: server.isRunning(),
      port: server.getPort() || Number(db.port) || 20128,
      baseUrl: "http://127.0.0.1:" + (server.getPort() || Number(db.port) || 20128) + "/v1",
      localApiKey: db.localApiKey,
      requireAuth: !!db.requireAuth,
      activeModel: db.activeModel || (models[0] ? models[0].id : "deepseek/deepseek-r1:free"),
      accounts: store.sanitizeAccounts(),
      models,
      providers: listProviders(),
      stats: db.stats,
      logs: db.logs || []
    };
  }

  async function start() {
    const db = store.get();
    db.activated = true;
    store.save();
    await server.start();
    return getState();
  }

  async function stop() {
    await server.stop();
    return getState();
  }

  async function setAutoStart(flag) {
    const db = store.get();
    db.autoStart = !!flag;
    store.save();
    if (flag && !server.isRunning()) await server.start();
    if (!flag && server.isRunning()) await server.stop();
    return getState();
  }

  async function setSettings({ port, requireAuth, activeModel } = {}) {
    const db = store.get();
    const nextPort = Number(port);
    let needRestart = false;
    if (nextPort >= 1024 && nextPort <= 65535 && nextPort !== db.port) {
      db.port = nextPort;
      needRestart = true;
    }
    if (typeof requireAuth === "boolean") db.requireAuth = requireAuth;
    if (typeof activeModel === "string") db.activeModel = activeModel;
    store.save();
    if (needRestart && server.isRunning()) {
      await server.stop();
      await server.start();
    }
    return getState();
  }

  return {
    getState,
    start,
    stop,
    setAutoStart,
    setSettings,
    regenKey: () => { store.regenKey(); return getState(); },
    saveAccount: (acc) => { store.upsertAccount(acc); return getState(); },
    removeAccount: (id) => { store.removeAccount(id); return getState(); },
    testAccount: (id) => client.testAccount(id),
    clearLogs: () => { store.clearLogs(); return getState(); },
    runChat: ({ model, messages, stream, max_tokens }, onDelta) =>
      client.executeCompletion({ model, messages, stream: stream !== false, max_tokens }, { onDelta })
  };
}

module.exports = { createModelEngine };
