const { createStore } = require("./r9-store");
const { createOAuthManager } = require("./r9-oauth");
const { createProxy } = require("./r9-proxy");
const { createServer } = require("./r9-server");
const { listProviders } = require("./r9-providers");

function createRouterEngine({ dataDir, openExternal, emit }) {
  const store = createStore(dataDir);
  const proxy = createProxy({ store });
  const server = createServer({ store, proxy });
  const oauth = createOAuthManager({ store, openExternal, emit });

  function getState() {
    const db = store.get();
    const { models } = proxy.listAvailableModels();
    return {
      ok: true,
      activated: !!db.activated,
      autoStart: db.autoStart !== false,
      running: server.isRunning(),
      port: server.getPort() || Number(db.port) || 20128,
      baseUrl: "http://127.0.0.1:" + (server.getPort() || Number(db.port) || 20128) + "/v1",
      localApiKey: db.localApiKey,
      requireAuth: !!db.requireAuth,
      activeTarget: db.activeTarget || (models[0] ? models[0].id : ""),
      accounts: store.sanitizeAccounts(),
      combos: db.combos || [],
      models,
      providers: listProviders(),
      stats: db.stats,
      logs: db.logs || [],
      oauthPending: oauth.isPending()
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

  async function setSettings({ port, requireAuth, activeTarget } = {}) {
    const db = store.get();
    const nextPort = Number(port);
    let needRestart = false;
    if (nextPort >= 1024 && nextPort <= 65535 && nextPort !== db.port) {
      db.port = nextPort;
      needRestart = true;
    }
    if (typeof requireAuth === "boolean") db.requireAuth = requireAuth;
    if (typeof activeTarget === "string") db.activeTarget = activeTarget;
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
    startOAuth: (opts) => oauth.startOpenRouter(opts),
    cancelOAuth: () => oauth.cancel(),
    saveAccount: (acc) => { store.upsertAccount(acc); return getState(); },
    removeAccount: (id) => { store.removeAccount(id); return getState(); },
    testAccount: (id) => proxy.testAccount(id),
    saveCombo: (combo) => { store.saveCombo(combo); return getState(); },
    removeCombo: (id) => { store.removeCombo(id); return getState(); },
    clearLogs: () => { store.clearLogs(); return getState(); },
    runChat: ({ model, messages, stream, max_tokens }, onDelta) =>
      proxy.executeCompletion({ model, messages, stream: stream !== false, max_tokens }, { onDelta })
  };
}

module.exports = { createRouterEngine };
