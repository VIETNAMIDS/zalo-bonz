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
      getIcons: () => _rbRE.ipcRenderer.invoke("rb-r9-icons"),
      activate: () => _rbRE.ipcRenderer.invoke("rb-r9-activate"),
      update: () => _rbRE.ipcRenderer.invoke("rb-r9-update"),
      uninstall: (opts) => _rbRE.ipcRenderer.invoke("rb-r9-uninstall", opts),
      start: () => _rbRE.ipcRenderer.invoke("rb-r9-start"),
      stop: () => _rbRE.ipcRenderer.invoke("rb-r9-stop"),
      setAutoStart: (flag) => _rbRE.ipcRenderer.invoke("rb-r9-autostart", flag),
      setSettings: (opts) => _rbRE.ipcRenderer.invoke("rb-r9-settings", opts),
      regenKey: () => _rbRE.ipcRenderer.invoke("rb-r9-regen-key"),
      saveAccount: (acc) => _rbRE.ipcRenderer.invoke("rb-r9-acc-save", acc),
      removeAccount: (id) => _rbRE.ipcRenderer.invoke("rb-r9-acc-del", id),
      testAccount: (id) => _rbRE.ipcRenderer.invoke("rb-r9-acc-test", id),
      clearLogs: () => _rbRE.ipcRenderer.invoke("rb-r9-clear-logs"),
      chat: (payload) => _rbRE.ipcRenderer.invoke("rb-r9-chat", payload),
      openUrl: (url) => _rbRE.ipcRenderer.invoke("rb-r9-open-url", url),
      onProgress: (cb) => _on("rb-r9-progress", cb),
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
    const _rResolveBase = () => {
      const inst = _rPath.resolve(_rPath.dirname(process.execPath), "..");
      try {
        _rFs.mkdirSync(inst, { recursive: true });
        const probe = _rPath.join(inst, ".rb_wtest");
        _rFs.writeFileSync(probe, "1");
        _rFs.unlinkSync(probe);
        return inst;
      } catch {
        return _rPath.join(_rApp.getPath("appData"), "ruaxbonz");
      }
    };
    const _rBase = _rResolveBase();
    const _rDir = _rPath.join(_rBase, "model");
    const _rIconDir = _rPath.join(_rBase, "iconapp");
    const _rIdxFile = _rPath.join(_rDir, "model-index.js");
    const _rManFile = _rPath.join(_rDir, "manifest.json");
    const _rIconManFile = _rPath.join(_rIconDir, "manifest.json");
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

    const _rGetBuf = (url, depth = 0) => new Promise((resolve, reject) => {
      if (depth > 5) return reject(new Error("Quá nhiều chuyển hướng"));
      const req = _rHttps.get(url, { headers: { "User-Agent": "ruaxbonz-models" }, timeout: 20000 }, (res) => {
        if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          return resolve(_rGetBuf(res.headers.location, depth + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error("HTTP " + res.statusCode));
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
      });
      req.on("error", reject);
      req.on("timeout", () => req.destroy(new Error("Timeout tải tài nguyên")));
    });

    const _rResolveRef = async () => {
      try {
        const atom = (await _rGetBuf("https://github.com/" + _rRepo + "/commits/main.atom?t=" + Date.now())).toString("utf8");
        const m = atom.match(/Commit\/([0-9a-f]{40})/);
        if (m && m[1]) return m[1];
      } catch {}
      return "main";
    };

    const _rReadJson = (p) => {
      try { if (_rFs.existsSync(p)) return JSON.parse(_rFs.readFileSync(p, "utf8")); } catch {}
      return null;
    };

    const _rReadIcons = () => {
      const icons = {};
      try {
        if (!_rFs.existsSync(_rIconDir)) return icons;
        for (const name of _rFs.readdirSync(_rIconDir)) {
          const ext = _rPath.extname(name).toLowerCase();
          if (![".svg", ".png", ".jpg", ".jpeg", ".webp"].includes(ext)) continue;
          const mime = ext === ".svg" ? "image/svg+xml" : (ext === ".png" ? "image/png" : (ext === ".webp" ? "image/webp" : "image/jpeg"));
          const key = _rPath.basename(name, ext).toLowerCase();
          icons[key] = "data:" + mime + ";base64," + _rFs.readFileSync(_rPath.join(_rIconDir, name)).toString("base64");
        }
      } catch {}
      return icons;
    };

    const _rLoadEngine = () => {
      if (!_rFs.existsSync(_rIdxFile)) return null;
      try {
        for (const k of Object.keys(require.cache)) {
          if (k.startsWith(_rDir)) delete require.cache[k];
        }
      } catch {}
      const mod = require(_rIdxFile);
      _rEngine = mod.createModelEngine({ dataDir: _rDir });
      return _rEngine;
    };

    const _rDownloadFolder = async (ref, folder, dstDir, startPct, endPct) => {
      const base = "https://raw.githubusercontent.com/" + _rRepo + "/" + ref + "/" + folder + "/";
      const man = JSON.parse((await _rGetBuf(base + "manifest.json?t=" + Date.now())).toString("utf8"));
      const files = Array.isArray(man.files) ? man.files : [];
      if (!files.length) throw new Error("Manifest " + folder + " trống");
      _rFs.mkdirSync(dstDir, { recursive: true });
      for (let i = 0; i < files.length; i++) {
        const fname = files[i];
        const pct = startPct + Math.round(((i + 1) / files.length) * (endPct - startPct));
        _rEmit("rb-r9-progress", { pct, msg: "Đang tải " + folder + "/" + fname + " (" + (i + 1) + "/" + files.length + ")..." });
        const buf = await _rGetBuf(base + fname + "?t=" + Date.now());
        const dst = _rPath.join(dstDir, fname);
        const tmp = dst + ".tmp";
        _rFs.writeFileSync(tmp, buf);
        _rFs.renameSync(tmp, dst);
      }
      _rFs.writeFileSync(_rPath.join(dstDir, "manifest.json"), JSON.stringify(man, null, 2), "utf8");
      return man;
    };

    const _rMigrateOldC = () => {
      try {
        const oldRoot = _rPath.join(_rApp.getPath("appData"), "ruaxbonz");
        if (oldRoot.toLowerCase() === _rBase.toLowerCase() || !_rFs.existsSync(oldRoot)) return;
        const oldDb = _rPath.join(oldRoot, "model", "db.json");
        if (_rFs.existsSync(oldDb) && !_rFs.existsSync(_rDbFile)) {
          _rFs.mkdirSync(_rDir, { recursive: true });
          _rFs.copyFileSync(oldDb, _rDbFile);
        }
        _rFs.rmSync(oldRoot, { recursive: true, force: true });
      } catch {}
    };

    const _rDownloadAll = async () => {
      _rEmit("rb-r9-progress", { pct: 6, msg: "Đang chuẩn bị thư mục tại " + _rBase + "..." });
      _rMigrateOldC();
      const ref = await _rResolveRef();
      await _rDownloadFolder(ref, "iconapp", _rIconDir, 10, 42);
      await _rDownloadFolder(ref, "model", _rDir, 45, 88);
      _rEmit("rb-r9-progress", { pct: 95, msg: "Đang nạp Gemini & ChatGPT tại " + _rDir + "..." });
      if (_rEngine) { try { await _rEngine.stop(); } catch {} _rEngine = null; }
      const eng = _rLoadEngine();
      await eng.start();
      _rEmit("rb-r9-progress", { pct: 100, msg: "Đã tải xong vào " + _rBase + "!" });
      return eng;
    };

    const _rRequireEngine = () => {
      if (_rEngine) return _rEngine;
      const eng = _rLoadEngine();
      if (!eng) throw new Error("Chưa tải gói AI về " + _rBase + ". Hãy bấm Kích hoạt trước.");
      return eng;
    };

    const _rWrapState = (st) => Object.assign({
      installed: true,
      installDir: _rBase,
      modelDir: _rDir,
      iconDir: _rIconDir,
      engineVersion: (_rReadJson(_rManFile) || {}).version || "",
      icons: _rReadIcons()
    }, st);

    _rIpc.handle("rb-r9-icons", async () => ({ ok: true, iconDir: _rIconDir, icons: _rReadIcons() }));

    _rIpc.handle("rb-r9-status", async () => {
      try {
        const installed = _rFs.existsSync(_rIdxFile);
        const icons = _rReadIcons();
        if (!installed) {
          return { ok: true, installed: false, activated: false, running: false, port: 20128, installDir: _rBase, modelDir: _rDir, iconDir: _rIconDir, icons };
        }
        const eng = _rRequireEngine();
        return _rWrapState(eng.getState());
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-activate", async () => {
      try { return _rWrapState((await _rDownloadAll()).getState()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });

    _rIpc.handle("rb-r9-update", async () => {
      try { return _rWrapState((await _rDownloadAll()).getState()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });

    _rIpc.handle("rb-r9-uninstall", async (_ev, opts) => {
      try {
        if (_rEngine) { try { await _rEngine.stop(); } catch {} _rEngine = null; }
        for (const pair of [[_rDir, _rManFile], [_rIconDir, _rIconManFile]]) {
          const man = _rReadJson(pair[1]);
          const list = ["manifest.json"].concat(man && Array.isArray(man.files) ? man.files : []);
          for (const fn of list) {
            try { const p = _rPath.join(pair[0], fn); if (_rFs.existsSync(p)) _rFs.unlinkSync(p); } catch {}
          }
        }
        if (opts && opts.wipeDb && _rFs.existsSync(_rDbFile)) {
          try { _rFs.unlinkSync(_rDbFile); } catch {}
        }
        return { ok: true, installed: false, activated: false, running: false, installDir: _rBase, modelDir: _rDir, iconDir: _rIconDir, icons: {} };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    });

    _rIpc.handle("rb-r9-start", async () => {
      try { return _rWrapState(await _rRequireEngine().start()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-stop", async () => {
      try { return _rWrapState(await _rRequireEngine().stop()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-autostart", async (_ev, flag) => {
      try { return _rWrapState(await _rRequireEngine().setAutoStart(flag)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-settings", async (_ev, opts) => {
      try { return _rWrapState(await _rRequireEngine().setSettings(opts)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-regen-key", async () => {
      try { return _rWrapState(_rRequireEngine().regenKey()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-save", async (_ev, acc) => {
      try { return _rWrapState(_rRequireEngine().saveAccount(acc)); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-del", async (_ev, id) => {
      try { const eng = _rRequireEngine(); eng.removeAccount(id); return _rWrapState(eng.getState()); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-acc-test", async (_ev, id) => {
      try { return await _rRequireEngine().testAccount(id); }
      catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    });
    _rIpc.handle("rb-r9-clear-logs", async () => {
      try { return _rWrapState(_rRequireEngine().clearLogs()); }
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
