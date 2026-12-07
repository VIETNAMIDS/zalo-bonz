const R9_PRELOAD_MARKER = "/* rb-r9-preload */";
const R9_PRELOAD_SNIPPET = "\n" + R9_PRELOAD_MARKER + "\n" + String.raw`try {
  const _rbRE = require("electron");
  if (_rbRE && _rbRE.contextBridge && _rbRE.ipcRenderer) {
    const _on = (ch, cb) => {
      if (typeof cb !== "function") return () => {};
      const fn = (_ev, data) => { try { cb(data); } catch {} };
      _rbRE.ipcRenderer.on(ch, fn);
      return () => _rbRE.ipcRenderer.removeListener(ch, fn);
    };
    _rbRE.contextBridge.exposeInMainWorld("rbResources", {
      status: () => _rbRE.ipcRenderer.invoke("rb-r9-status"),
      activate: () => _rbRE.ipcRenderer.invoke("rb-r9-activate"),
      update: () => _rbRE.ipcRenderer.invoke("rb-r9-update"),
      uninstall: (opts) => _rbRE.ipcRenderer.invoke("rb-r9-uninstall", opts),
      start: () => _rbRE.ipcRenderer.invoke("rb-r9-start"),
      stop: () => _rbRE.ipcRenderer.invoke("rb-r9-stop"),
      setAutoStart: (flag) => _rbRE.ipcRenderer.invoke("rb-r9-autostart", flag),
      setSettings: (opts) => _rbRE.ipcRenderer.invoke("rb-r9-settings", opts),
      regenKey: () => _rbRE.ipcRenderer.invoke("rb-r9-regen-key"),
      startOAuth: (opts) => _rbRE.ipcRenderer.invoke("rb-r9-oauth-start", opts),
      cancelOAuth: () => _rbRE.ipcRenderer.invoke("rb-r9-oauth-cancel"),
      saveAccount: (acc) => _rbRE.ipcRenderer.invoke("rb-r9-acc-save", acc),
      removeAccount: (id) => _rbRE.ipcRenderer.invoke("rb-r9-acc-del", id),
      testAccount: (id) => _rbRE.ipcRenderer.invoke("rb-r9-acc-test", id),
      saveCombo: (combo) => _rbRE.ipcRenderer.invoke("rb-r9-combo-save", combo),
      removeCombo: (id) => _rbRE.ipcRenderer.invoke("rb-r9-combo-del", id),
      clearLogs: () => _rbRE.ipcRenderer.invoke("rb-r9-clear-logs"),
      chat: (payload) => _rbRE.ipcRenderer.invoke("rb-r9-chat", payload),
      openUrl: (url) => _rbRE.ipcRenderer.invoke("rb-r9-open-url", url),
      onProgress: (cb) => _on("rb-r9-progress", cb),
      onOAuth: (cb) => _on("rb-r9-oauth", cb),
      onChatDelta: (cb) => _on("rb-r9-chat-delta", cb),
    });
  }
} catch {}
/* /rb-r9-preload */
`;

const R9_MAIN_MARKER = "/* rb-r9-main */";
const R9_MAIN_SNIPPET = R9_MAIN_MARKER + "\n" + String.raw`try {
  const { app: _rApp, ipcMain: _rIpc, shell: _rShell, BrowserWindow: _rWin } = require("electron");
  const _rFs = (() => { try { return require("original-fs"); } catch { return require("fs"); } })();
  const _rPath = require("path");
  const _rHttps = require("https");

  if (_rIpc && typeof _rIpc.handle === "function") {
    const _rDir = _rPath.join(_rApp.getPath("appData"), "ruaxbonz", "9router");
    const _rIdxFile = _rPath.join(_rDir, "r9-index.js");
    const _rManFile = _rPath.join(_rDir, "manifest.json");
    const _rDbFile = _rPath.join(_rDir, "db.json");
    const _rRepo = "VIETNAMIDS/zalo-bonz";
    let _rEngine = null;

    const _rEmit = (ch, data) => {
      try {
        for (const w of (_rWin ? _rWin.getAllWindows() : [])) {
          if (w && !w.isDestroyed() && w.webContents) w.webContents.send(ch, data);
        }
      } catch {}
    };

    const _rGetText = (url, depth = 0) => new Promise((resolve, reject) => {
      if (depth > 5) return reject(new Error("Quá nhiều chuyển hướng"));
      const req = _rHttps.get(url, { headers: { "User-Agent": "ruaxbonz-9router" }, timeout: 20000 }, (res) => {
        if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          return resolve(_rGetText(res.headers.location, depth + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error("HTTP " + res.statusCode));
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      });
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("Timeout tải tài nguyên")));
    });

    const _rResolveRef = async () => {
      try {
        const atom = await _rGetText("https://github.com/" + _rRepo + "/commits/main.atom?t=" + Date.now());
        const m = atom.match(/Commit\/([0-9a-f]{40})/);
        if (m && m[1]) return m[1];
      } catch {}
      return "main";
    };

    const _rReadManifestVer = () => {
      try {
        if (_rFs.existsSync(_rManFile)) return JSON.parse(_rFs.readFileSync(_rManFile, "utf8")).version || "";
      } catch {}
      return "";
    };

    const _rLoadEngine = () => {
      if (!_rFs.existsSync(_rIdxFile)) return null;
      try {
        for (const k of Object.keys(require.cache)) {
          if (k.startsWith(_rDir)) delete require.cache[k];
        }
      } catch {}
      const mod = require(_rIdxFile);
      _rEngine = mod.createRouterEngine({
        dataDir: _rDir,
        openExternal: (u) => { try { _rShell.openExternal(u); } catch {} },
        emit: _rEmit
      });
      return _rEngine;
    };

    const _rDownloadEngine = async () => {
      _rEmit("rb-r9-progress", { pct: 8, msg: "Đang kiểm tra phiên bản 9Router mới nhất..." });
      const ref = await _rResolveRef();
      const base = "https://raw.githubusercontent.com/" + _rRepo + "/" + ref + "/9router/";
      const manRaw = await _rGetText(base + "manifest.json?t=" + Date.now());
      const man = JSON.parse(manRaw);
      const files = Array.isArray(man.files) ? man.files : [];
      if (!files.length) throw new Error("Manifest 9Router trống");
      _rFs.mkdirSync(_rDir, { recursive: true });
      for (let i = 0; i < files.length; i++) {
        const fname = files[i];
        const pct = 15 + Math.round(((i + 1) / files.length) * 70);
        _rEmit("rb-r9-progress", { pct, msg: "Đang tải " + fname + " (" + (i + 1) + "/" + files.length + ")..." });
        const content = await _rGetText(base + fname + "?t=" + Date.now());
        const dst = _rPath.join(_rDir, fname);
        const tmp = dst + ".tmp";
        _rFs.writeFileSync(tmp, content, "utf8");
        _rFs.renameSync(tmp, dst);
      }
      _rFs.writeFileSync(_rManFile, JSON.stringify(man, null, 2), "utf8");
      _rEmit("rb-r9-progress", { pct: 92, msg: "Đang nạp và khởi chạy ngầm 9Router..." });
      if (_rEngine) { try { await _rEngine.stop(); } catch {} _rEngine = null; }
      const eng = _rLoadEngine();
      await eng.start();
      _rEmit("rb-r9-progress", { pct: 100, msg: "9Router đã sẵn sàng và đang chạy ngầm!" });
      return eng;
    };

    const _rRequireEngine = () => {
      if (_rEngine) return _rEngine;
      const eng = _rLoadEngine();
      if (!eng) throw new Error("9Router chưa được tải. Hãy bấm Kích hoạt trước.");
      return eng;
    };

    _rIpc.handle("rb-r9-status", async () => {
      try {
        const installed = _rFs.existsSync(_rIdxFile);
        const engineVersion = _rReadManifestVer();
        if (!installed) {
          return { ok: true, installed: false, activated: false, running: false, port: 20128, engineVersion };
        }
        const eng = _rRequireEngine();
        return Object.assign({ installed: true, engineVersion }, eng.getState());
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-activate", async () => {
      try {
        const eng = await _rDownloadEngine();
        return Object.assign({ installed: true, engineVersion: _rReadManifestVer() }, eng.getState());
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-update", async () => {
      try {
        const eng = await _rDownloadEngine();
        return Object.assign({ installed: true, engineVersion: _rReadManifestVer() }, eng.getState());
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-uninstall", async (_ev, opts) => {
      try {
        if (_rEngine) { try { await _rEngine.stop(); } catch {} _rEngine = null; }
        for (const fn of ["manifest.json", "r9-index.js", "r9-server.js", "r9-proxy.js", "r9-oauth.js", "r9-store.js", "r9-providers.js"]) {
          try { const p = _rPath.join(_rDir, fn); if (_rFs.existsSync(p)) _rFs.unlinkSync(p); } catch {}
        }
        if (opts && opts.wipeDb && _rFs.existsSync(_rDbFile)) {
          try { _rFs.unlinkSync(_rDbFile); } catch {}
        }
        return { ok: true, installed: false, activated: false, running: false };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-start", async () => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, await eng.start()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-stop", async () => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, await eng.stop()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-autostart", async (_ev, flag) => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, await eng.setAutoStart(flag)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-settings", async (_ev, opts) => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, await eng.setSettings(opts)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-regen-key", async () => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, eng.regenKey()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-oauth-start", async (_ev, opts) => {
      try { const eng = _rRequireEngine(); return await eng.startOAuth(opts || {}); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-oauth-cancel", async () => {
      try { return _rEngine ? _rEngine.cancelOAuth() : { ok: true }; }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-save", async (_ev, acc) => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, eng.saveAccount(acc)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-del", async (_ev, id) => {
      try { const eng = _rRequireEngine(); eng.removeAccount(id); return Object.assign({ installed: true }, eng.getState()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-test", async (_ev, id) => {
      try { const eng = _rRequireEngine(); return await eng.testAccount(id); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-combo-save", async (_ev, combo) => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, eng.saveCombo(combo)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-combo-del", async (_ev, id) => {
      try { const eng = _rRequireEngine(); eng.removeCombo(id); return Object.assign({ installed: true }, eng.getState()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-clear-logs", async () => {
      try { const eng = _rRequireEngine(); return Object.assign({ installed: true }, eng.clearLogs()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-chat", async (_ev, payload) => {
      try {
        const eng = _rRequireEngine();
        const reqId = payload && payload.reqId ? payload.reqId : "";
        return await eng.runChat(payload || {}, (delta) => _rEmit("rb-r9-chat-delta", { reqId, delta }));
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });
    _rIpc.handle("rb-r9-open-url", async (_ev, url) => {
      try { if (url) await _rShell.openExternal(String(url)); return { ok: true }; }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });

    if (_rApp && typeof _rApp.whenReady === "function") {
      _rApp.whenReady().then(() => setTimeout(async () => {
        try {
          if (!_rFs.existsSync(_rIdxFile) || !_rFs.existsSync(_rDbFile)) return;
          const db = JSON.parse(_rFs.readFileSync(_rDbFile, "utf8"));
          if (db && db.activated && db.autoStart !== false) {
            const eng = _rLoadEngine();
            if (eng) await eng.start();
          }
        } catch {}
      }, 800));
    }
  }
} catch {}
/* /rb-r9-main */
`;

function 注入r9预加载(source) {
  let out = String(source || "")
    .replace(/\n?\/\* rb-r9-preload \*\/[\s\S]*?\/\* \/rb-r9-preload \*\/\n?/g, "")
    .replace(/\n?\/\* rb-r9-preload \*\/[\s\S]*?(?=\/\* rb-|$)/g, "");
  return out + R9_PRELOAD_SNIPPET;
}

function 注入r9引导(source) {
  let out = String(source || "")
    .replace(/\n?\/\* rb-r9-main \*\/[\s\S]*?\/\* \/rb-r9-main \*\/\n?/g, "")
    .replace(/\n?\/\* rb-r9-main \*\/[\s\S]*?(?=\/\* rb-|const handleEntryCompactApp|["']use strict["']|$)/g, "");
  return R9_MAIN_SNIPPET + out;
}

module.exports = { 注入r9预加载, 注入r9引导 };
