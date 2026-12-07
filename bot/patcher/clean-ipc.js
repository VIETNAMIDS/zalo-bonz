const { 注入迁移预加载, 注入迁移引导 } = require("./move-ipc");
const CLEAN_PRELOAD_MARKER = "/* rb-clean-preload */";
const CLEAN_PRELOAD_SNIPPET = "\n" + CLEAN_PRELOAD_MARKER + "\n" + String.raw`try {
  const _rbCE = require("electron");
  if (_rbCE && _rbCE.contextBridge && _rbCE.ipcRenderer) {
    _rbCE.contextBridge.exposeInMainWorld("rbClean", {
      isAdmin: () => _rbCE.ipcRenderer.invoke("rb-clean-is-admin"),
      relaunchAdmin: () => _rbCE.ipcRenderer.invoke("rb-clean-relaunch-admin"),
      scanZalo: () => _rbCE.ipcRenderer.invoke("rb-clean-scan-zalo"),
      cleanZalo: (cats) => _rbCE.ipcRenderer.invoke("rb-clean-zalo", cats),
      listApps: () => _rbCE.ipcRenderer.invoke("rb-clean-apps"),
      getIcons: (items) => _rbCE.ipcRenderer.invoke("rb-clean-icons", items),
      uninstallApp: (appInfo) => _rbCE.ipcRenderer.invoke("rb-clean-uninstall", appInfo),
      deepClean: () => _rbCE.ipcRenderer.invoke("rb-clean-deep"),
      onProgress: (cb) => {
        if (typeof cb !== "function") return () => {};
        const fn = (_ev, data) => { try { cb(data); } catch {} };
        _rbCE.ipcRenderer.on("rb-clean-progress", fn);
        return () => _rbCE.ipcRenderer.removeListener("rb-clean-progress", fn);
      },
    });
  }
} catch {}
/* /rb-clean-preload */
`;

const CLEAN_MAIN_MARKER = "/* rb-clean-main */";
const CLEAN_MAIN_SNIPPET = CLEAN_MAIN_MARKER + "\n" + String.raw`try {
  const { app: _cApp, ipcMain: _cIpc, session: _cSess } = require("electron");
  const _cFs = require("fs");
  const _cPath = require("path");
  const _cCp = require("child_process");
  const _cOs = require("os");

  if (_cIpc && typeof _cIpc.handle === "function") {
    const _psExe = "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
    const _runPs = (script, timeout = 30000) => new Promise((resolve, reject) => {
      const fullPs = "[Console]::OutputEncoding=[Text.Encoding]::UTF8;$OutputEncoding=[Text.Encoding]::UTF8; " + script;
      const enc = Buffer.from(fullPs, "utf16le").toString("base64");
      _cCp.execFile(_psExe, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", enc], { windowsHide: true, timeout, maxBuffer: 12 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err && !stdout) return reject(new Error((stderr || err.message || "").trim() || "PowerShell error"));
        resolve(String(stdout || ""));
      });
    });

    let _adminCached = null;
    const _checkAdmin = async () => {
      if (_adminCached !== null) return _adminCached;
      try {
        await new Promise((res, rej) => _cCp.execFile("net", ["session"], { windowsHide: true, timeout: 2500 }, (e) => e ? rej(e) : res()));
        return (_adminCached = true);
      } catch {
        try {
          const out = await _runPs("([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)", 8000);
          return (_adminCached = out.trim().toLowerCase() === "true");
        } catch { return (_adminCached = false); }
      }
    };

    const _sendCleanProg = (ev, pct, label, detail) => {
      try { ev && ev.sender && ev.sender.send("rb-clean-progress", { pct, label, detail: detail || "" }); } catch {}
    };

    const _cacheRoot = () => {
      const d = _cPath.join(_cPath.resolve(_cPath.dirname(process.execPath), ".."), "cache");
      for (const s of ["anh", "voice", "link", "sticker", "cache"]) { try { _cFs.mkdirSync(_cPath.join(d, s), { recursive: true }); } catch {} }
      return d;
    };
    const _linkCacheDirs = () => {
      try {
        const root = _cacheRoot(), zl = _cPath.join(process.env.LOCALAPPDATA || _cPath.join(_cOs.homedir(), "AppData", "Local"), "ZaloPC");
        if (!_cFs.existsSync(zl)) return;
        const moveFiles = (src, dst) => {
          for (const e of _cFs.readdirSync(src, { withFileTypes: true })) {
            const sp = _cPath.join(src, e.name), dp = _cPath.join(dst, e.name);
            try { if (e.isDirectory()) { _cFs.mkdirSync(dp, { recursive: true }); moveFiles(sp, dp); _cFs.rmdirSync(sp); } else { _cFs.renameSync(sp, dp); } } catch {}
          }
        };
        for (const ent of _cFs.readdirSync(zl, { withFileTypes: true })) {
          if (!ent.isDirectory() || !/^\d+$/.test(ent.name)) continue;
          const uidDir = _cPath.join(zl, ent.name), dl = _cPath.join(uidDir, "ZaloDownloads");
          for (const [src, dst] of [[_cPath.join(dl, "picture"), _cPath.join(root, "anh")], [_cPath.join(dl, "voice"), _cPath.join(root, "voice")], [_cPath.join(dl, "richThumb"), _cPath.join(root, "link")], [_cPath.join(uidDir, "sticker"), _cPath.join(root, "sticker")], [_cPath.join(dl, "Cache"), _cPath.join(root, "cache")]]) {
            try {
              if (_cFs.existsSync(src)) {
                if (_cFs.lstatSync(src).isSymbolicLink()) continue;
                moveFiles(src, dst);
                if (_cFs.readdirSync(src).length === 0) _cFs.rmdirSync(src); else continue;
              } else { _cFs.mkdirSync(_cPath.dirname(src), { recursive: true }); }
              _cCp.execFileSync("cmd", ["/c", "mklink", "/J", src, dst], { windowsHide: true, timeout: 4000 });
            } catch {}
          }
        }
      } catch {}
    };
    setTimeout(_linkCacheDirs, 1200);

    const _collectTargets = () => {
      const localApp = process.env.LOCALAPPDATA || _cPath.join(_cOs.homedir(), "AppData", "Local");
      const roamApp = process.env.APPDATA || _cPath.join(_cOs.homedir(), "AppData", "Roaming");
      const zaloLocal = _cPath.join(localApp, "ZaloPC"), zaloRoam = _cPath.join(roamApp, "ZaloData");
      const cats = { images: [], voice: [], link: [], sticker: [], cache: [] };
      const seen = { images: new Set(), voice: new Set(), link: new Set(), sticker: new Set(), cache: new Set() };
      const pushIf = (k, p) => { try { if (p && _cFs.existsSync(p)) { const r = _cFs.realpathSync(p); if (!seen[k].has(r)) { seen[k].add(r); cats[k].push(r); } } } catch {} };
      const rc = _cacheRoot();
      pushIf("images", _cPath.join(rc, "anh")); pushIf("voice", _cPath.join(rc, "voice"));
      pushIf("link", _cPath.join(rc, "link")); pushIf("sticker", _cPath.join(rc, "sticker")); pushIf("cache", _cPath.join(rc, "cache"));
      try {
        if (_cFs.existsSync(zaloLocal)) {
          for (const entry of _cFs.readdirSync(zaloLocal, { withFileTypes: true })) {
            if (!entry.isDirectory()) continue;
            const d = _cPath.join(zaloLocal, entry.name);
            if (/^\d+$/.test(entry.name)) {
              const dl = _cPath.join(d, "ZaloDownloads");
              pushIf("images", _cPath.join(dl, "picture")); pushIf("images", _cPath.join(dl, "fileThumb"));
              pushIf("voice", _cPath.join(dl, "voice")); pushIf("link", _cPath.join(dl, "richThumb"));
              pushIf("link", _cPath.join(dl, "zinstant")); pushIf("link", _cPath.join(dl, "fileNoise"));
              pushIf("sticker", _cPath.join(d, "sticker")); pushIf("cache", _cPath.join(dl, "Cache")); pushIf("cache", _cPath.join(dl, ".rescache"));
            } else if (["qos", "action", "update"].includes(entry.name)) pushIf("cache", d);
          }
        }
      } catch {}
      try {
        if (_cFs.existsSync(zaloRoam)) {
          pushIf("sticker", _cPath.join(zaloRoam, "tf-models", "stk_sug"));
          pushIf("link", _cPath.join(zaloRoam, "Service Worker")); pushIf("link", _cPath.join(zaloRoam, "Partitions", "zalo", "Service Worker"));
          for (const idbDir of [_cPath.join(zaloRoam, "IndexedDB"), _cPath.join(zaloRoam, "Partitions", "zalo", "IndexedDB")]) {
            if (_cFs.existsSync(idbDir)) for (const e of _cFs.readdirSync(idbDir, { withFileTypes: true })) if (e.isDirectory() && /^https_/i.test(e.name)) pushIf("link", _cPath.join(idbDir, e.name));
          }
          for (const sub of ["Cache", "Code Cache", "DawnCache", "GPUCache", "logs"]) pushIf("cache", _cPath.join(zaloRoam, sub));
          const pz = _cPath.join(zaloRoam, "Partitions", "zalo");
          if (_cFs.existsSync(pz)) for (const e of _cFs.readdirSync(pz, { withFileTypes: true })) if (e.isDirectory() && /^(Cache|Code Cache|DawnCache|GPUCache|old_DawnCache_|old_GPUCache_)/i.test(e.name)) pushIf("cache", _cPath.join(pz, e.name));
        }
      } catch {}
      return cats;
    };

    const _statTarget = (target, outItems) => {
      let bytes = 0, count = 0;
      try {
        const rootSt = _cFs.statSync(target);
        if (!rootSt.isDirectory()) {
          if (outItems.length < 30) outItems.push({ name: _cPath.basename(target), path: target, size: rootSt.size });
          return { bytes: rootSt.size, count: 1 };
        }
      } catch { return { bytes: 0, count: 0 }; }
      const walk = (cur, depth) => {
        if (depth > 6) return;
        let ents;
        try { ents = _cFs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          const full = _cPath.join(cur, e.name);
          if (e.isDirectory()) walk(full, depth + 1);
          else {
            try {
              const st = _cFs.statSync(full);
              bytes += st.size;
              count++;
              if (outItems.length < 30) outItems.push({ name: e.name, path: full, size: st.size });
            } catch {}
          }
        }
      };
      walk(target, 0);
      return { bytes, count };
    };

    const _wipeSlow = async (ev, targets, startPct, endPct, labelPrefix) => {
      const files = [];
      const dirs = [];
      for (const t of targets) {
        if (!t || !_cFs.existsSync(t)) continue;
        try {
          const st = _cFs.statSync(t);
          if (!st.isDirectory()) { files.push({ full: t, size: st.size || 0 }); continue; }
        } catch { continue; }
        const walk = (cur, d) => {
          if (d > 6) return;
          let ents;
          try { ents = _cFs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
          for (const e of ents) {
            const full = _cPath.join(cur, e.name);
            if (e.isDirectory()) { walk(full, d + 1); dirs.push(full); }
            else {
              let sz = 0;
              try { sz = _cFs.statSync(full).size || 0; } catch {}
              files.push({ full, size: sz });
            }
          }
        };
        walk(t, 0);
      }
      if (!files.length && !dirs.length) return { removed: 0, freed: 0 };
      let removed = 0, freed = 0;
      const stepWait = files.length <= 25 ? 85 : files.length <= 80 ? 35 : 0;
      const logEvery = Math.max(1, Math.floor(files.length / 18));
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        try { _cFs.unlinkSync(f.full); removed++; freed += f.size; } catch {}
        if (i % logEvery === 0 || i === files.length - 1) {
          const pct = Math.round(startPct + ((i + 1) / Math.max(1, files.length)) * (endPct - startPct));
          _sendCleanProg(ev, pct, labelPrefix + " (" + (i + 1) + "/" + files.length + ")", f.full);
          if (stepWait) await new Promise((r) => setTimeout(r, stepWait));
        }
      }
      for (const d of dirs) { try { _cFs.rmdirSync(d); } catch {} }
      return { removed, freed };
    };
    const _safeAppDir = (p, appName, pub) => {
      if (!p || typeof p !== "string") return false;
      const clean = _cPath.resolve(p.replace(/^"+|"+$/g, "").trim());
      if (clean.length < 12) return false;
      if (/(?:^|\\)(appdata|local|roaming|locallow|programs|program files|program files \(x86\)|common|common files|windows|system32|users|desktop|documents|downloads|pictures|videos|music|temp|programdata|ruaxbonz|zalopc|zalodata)$/i.test(clean)) return false;
      const parts = clean.split(/[\\/]+/).filter(Boolean);
      if (parts.length < 4) return false;
      const base = _cPath.basename(clean).toLowerCase();
      const tokens = String((appName || "") + " " + (pub || "")).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
      return tokens.some((t) => base.includes(t)) && _cFs.existsSync(clean);
    };

    _cIpc.handle("rb-clean-is-admin", async () => ({ ok: true, admin: await _checkAdmin() }));

    _cIpc.handle("rb-clean-relaunch-admin", async () => {
      try {
        try {
          const zS = _cSess && typeof _cSess.fromPartition === "function" ? _cSess.fromPartition("persist:zalo") : null;
          if (zS) {
            try { await zS.cookies.set({ url: "https://zclient.zalo", domain: "zclient.zalo", name: "_remmeonce_", value: "y", httpOnly: true, secure: true, expirationDate: Math.floor(Date.now() / 1000) + 31536000 }); } catch {}
            try { await zS.cookies.flushStore(); } catch {}
            try { if (typeof zS.flushStorageData === "function") zS.flushStorageData(); } catch {}
          }
        } catch {}
        const instDir = _cPath.resolve(_cPath.dirname(process.execPath), "..");
        const exe = _cFs.existsSync(_cPath.join(instDir, "Zalo.exe")) ? _cPath.join(instDir, "Zalo.exe") : process.execPath;
        const psFile = _cPath.join(_cOs.tmpdir(), "rb_uac_relaunch.ps1");
        const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
        const script = [
          "Start-Sleep -Milliseconds 450",
          "for ($i = 0; $i -lt 30; $i++) { $p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue; if (-not $p) { break }; if ($i -ge 8) { $p | Stop-Process -Force -ErrorAction SilentlyContinue }; Start-Sleep -Milliseconds 250 }",
          "Start-Sleep -Milliseconds 250",
          "Start-Process -FilePath " + q(exe) + " -WorkingDirectory " + q(instDir),
          "Remove-Item -LiteralPath " + q(psFile) + " -Force -ErrorAction SilentlyContinue"
        ].join("\r\n");
        _cFs.writeFileSync(psFile, "\uFEFF" + script, "utf8");
        await _runPs("Start-Process -FilePath " + q(_psExe) + " -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File'," + q(psFile) + ") -Verb RunAs -ErrorAction Stop", 60000);
        setTimeout(() => { try { _cApp.exit(0); } catch {} }, 250);
        return { ok: true };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : "Đã hủy cấp quyền Admin (UAC)." }; }
    });

    _cIpc.handle("rb-clean-scan-zalo", async () => {
      try {
        const admin = await _checkAdmin();
        const cats = _collectTargets();
        const summary = {};
        for (const k of Object.keys(cats)) {
          let bytes = 0, count = 0;
          const items = [];
          for (const t of cats[k]) {
            const st = _statTarget(t, items);
            bytes += st.bytes;
            count += st.count;
          }
          items.sort((a, b) => b.size - a.size);
          summary[k] = { count, bytes, dirs: cats[k], items: items.slice(0, 18) };
        }
        return { ok: true, admin, summary };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });

    _cIpc.handle("rb-clean-zalo", async (ev, keys) => {
      try {
        if (!(await _checkAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới xóa được!" };
        const sel = Array.isArray(keys) ? keys.filter((k) => ["images", "voice", "link", "sticker", "cache"].includes(k)) : [];
        if (!sel.length) return { ok: false, error: "Chưa chọn mục nào để xóa." };
        const cats = _collectTargets();
        let totalRemoved = 0, totalFreed = 0;
        const span = 82 / Math.max(1, sel.length);
        for (let i = 0; i < sel.length; i++) {
          const k = sel[i];
          const sP = Math.round(6 + i * span);
          const eP = Math.round(6 + (i + 1) * span);
          _sendCleanProg(ev, sP, "Đang quét chính xác mục [" + k + "]…", (cats[k] || [])[0] || "Trống");
          await new Promise((r) => setTimeout(r, 180));
          const r = await _wipeSlow(ev, cats[k] || [], sP, eP, "Đang xóa [" + k + "]");
          totalRemoved += r.removed; totalFreed += r.freed;
        }
        if (sel.includes("cache") || sel.includes("link")) {
          _sendCleanProg(ev, 92, "Đang xả Cache phiên Chromium…", "Default Session & persist:zalo");
          await new Promise((r) => setTimeout(r, 180));
          try { if (_cSess && _cSess.defaultSession) await _cSess.defaultSession.clearCache(); } catch {}
          try { if (_cSess && typeof _cSess.fromPartition === "function") await _cSess.fromPartition("persist:zalo").clearCache(); } catch {}
        }
        _sendCleanProg(ev, 100, "Đã dọn sạch chính xác 100%!", totalRemoved + " tệp");
        return { ok: true, removed: totalRemoved, freed: totalFreed };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });

    const _iconFile = _cPath.join(_cacheRoot(), "app-icons.json");
    const _oldIconFile = _cPath.join(process.env.LOCALAPPDATA || _cOs.tmpdir(), "ZaloPC", "rb_app_icons_v2.json");
    const _iconCache = new Map();
    try {
      const src = _cFs.existsSync(_iconFile) ? _iconFile : (_cFs.existsSync(_oldIconFile) ? _oldIconFile : "");
      if (src) {
        const saved = JSON.parse(_cFs.readFileSync(src, "utf8"));
        for (const [k, v] of Object.entries(saved || {})) _iconCache.set(k, v);
        if (src !== _iconFile) _cFs.writeFileSync(_iconFile, JSON.stringify(Object.fromEntries(_iconCache)), "utf8");
      }
    } catch {}
    const _saveIconCache = () => {
      try { _cFs.writeFileSync(_iconFile, JSON.stringify(Object.fromEntries(_iconCache)), "utf8"); } catch {}
    };
    let _appsCache = null;

    _cIpc.handle("rb-clean-apps", async (_ev, forceRefresh) => {
      try {
        const admin = await _checkAdmin();
        if (_appsCache && !forceRefresh && Date.now() - _appsCache.at < 45000) {
          return { ok: true, admin, apps: _appsCache.apps.map((a) => ({ ...a, iconData: _iconCache.get(a.name) || "" })) };
        }
        const ps = [
          "$paths = @('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*')",
          "$list = Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and ($_.UninstallString -or $_.QuietUninstallString) -and $_.SystemComponent -ne 1 } | ForEach-Object {",
          "  [PSCustomObject]@{ name=$_.DisplayName; ver=$_.DisplayVersion; pub=$_.Publisher; sizeMb=[math]::Round(([double]($_.EstimatedSize))/1024,1); uninst=$_.UninstallString; quiet=$_.QuietUninstallString; loc=$_.InstallLocation; icon=$_.DisplayIcon; reg=$_.PSPath }",
          "} | Sort-Object name -Unique",
          "$list | ConvertTo-Json -Depth 2 -Compress"
        ].join("\n");
        const raw = await _runPs(ps, 15000);
        const parsed = raw && raw.trim() ? JSON.parse(raw.trim()) : [];
        const apps = (Array.isArray(parsed) ? parsed : (parsed ? [parsed] : [])).map((a) => ({ ...a, iconData: _iconCache.get(a.name) || "" }));
        _appsCache = { at: Date.now(), apps };
        return { ok: true, admin, apps };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });

    _cIpc.handle("rb-clean-icons", async (_ev, items) => {
      try {
        const list = Array.isArray(items) ? items.slice(0, 80) : [];
        const out = {};
        const todo = [];
        for (const it of list) {
          if (!it || !it.name) continue;
          if (_iconCache.has(it.name)) { out[it.name] = _iconCache.get(it.name); continue; }
          todo.push(it);
        }
        if (todo.length) {
          const b64In = Buffer.from(JSON.stringify(todo), "utf8").toString("base64");
          const ps = [
            "Add-Type -AssemblyName System.Drawing",
            "$items = ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + b64In + "')) | ConvertFrom-Json)",
            "$res = @{}",
            "foreach ($it in $items) {",
            "  $exe = $null",
            "  foreach ($c in @($it.icon, $it.uninst)) {",
            "    if (-not $c) { continue }",
            "    $p = ($c -replace '^\"([^\"]+)\".*','$1' -replace ',\\s*-?\\d+\\s*$','').Trim().Trim('\"')",
            "    if ($p -match '\\.(exe|ico)$' -and [IO.File]::Exists($p)) { $exe = $p; break }",
            "  }",
            "  if ($exe) {",
            "    try {",
            "      $ic = [System.Drawing.Icon]::ExtractAssociatedIcon($exe)",
            "      if ($ic) {",
            "        $bmp = $ic.ToBitmap(); $ms = New-Object IO.MemoryStream",
            "        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)",
            "        $res[$it.name] = 'data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray())",
            "        $ms.Dispose(); $bmp.Dispose(); $ic.Dispose()",
            "      }",
            "    } catch {}",
            "  }",
            "}",
            "$res | ConvertTo-Json -Compress"
          ].join("\n");
          const raw = await _runPs(ps, 12000).catch(() => "");
          if (raw && raw.trim().startsWith("{")) {
            const parsed = JSON.parse(raw.trim());
            for (const [k, v] of Object.entries(parsed)) { _iconCache.set(k, v); out[k] = v; }
          }
          for (const it of todo) if (!_iconCache.has(it.name)) _iconCache.set(it.name, "");
          _saveIconCache();
        }
        return { ok: true, icons: out };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });

    _cIpc.handle("rb-clean-uninstall", async (ev, appInfo) => {
      try {
        if (!(await _checkAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới gỡ & xóa app được!" };
        if (!appInfo || (!appInfo.uninst && !appInfo.quiet)) return { ok: false, error: "Không tìm thấy lệnh gỡ của ứng dụng." };
        const cmdStr = String(appInfo.quiet || appInfo.uninst || "").trim();
        _sendCleanProg(ev, 14, "Khởi chạy bộ gỡ cài đặt: " + appInfo.name, cmdStr);
        const msiMatch = cmdStr.match(/(\{[0-9A-Fa-f-]+\})/);
        if (/msiexec/i.test(cmdStr) && msiMatch) {
          _sendCleanProg(ev, 28, "Đang chạy msiexec /x " + msiMatch[1] + " (gỡ gói MSI)…", msiMatch[1]);
          await _runPs("Start-Process msiexec.exe -ArgumentList '/x','" + msiMatch[1] + "','/qn','/norestart' -Wait -WindowStyle Hidden", 120000);
        } else {
          const m = cmdStr.match(/^"([^"]+)"(.*)$/) || cmdStr.match(/^(\S+)(.*)$/);
          if (m) {
            const exePath = m[1].trim();
            let args = (m[2] || "").trim();
            if (!appInfo.quiet && !/\/S\b|\/VERYSILENT|\/SILENT|--uninstall|-s\b/i.test(args) && /unins/i.test(exePath)) {
              args = (args ? args + " " : "") + "/SILENT /NORESTART";
            }
            _sendCleanProg(ev, 32, "Đang thực thi trình gỡ cài đặt…", exePath + (args ? " " + args : ""));
            const ps = args
              ? "Start-Process -FilePath '" + exePath.replace(/'/g, "''") + "' -ArgumentList '" + args.replace(/'/g, "''") + "' -Wait"
              : "Start-Process -FilePath '" + exePath.replace(/'/g, "''") + "' -Wait";
            await _runPs(ps, 120000);
          }
        }
        _sendCleanProg(ev, 56, "Kiểm tra chính xác thư mục riêng của app…", appInfo.loc || "Không có InstallLocation");
        await new Promise((r) => setTimeout(r, 200));
        let freed = 0, removed = 0;
        if (_safeAppDir(appInfo.loc, appInfo.name, appInfo.pub)) {
          const r = await _wipeSlow(ev, [appInfo.loc], 58, 78, "Đang xóa tàn dư");
          removed += r.removed; freed += r.freed;
          try { _cFs.rmSync(appInfo.loc, { recursive: true, force: true }); } catch {}
        } else if (appInfo.loc) {
          _sendCleanProg(ev, 72, "Giữ nguyên thư mục dùng chung (tránh xóa nhầm)", appInfo.loc);
        }
        const shortReg = String(appInfo.reg || "").replace(/^Microsoft\.PowerShell\.Core\\Registry::/i, "").replace(/^HKEY_CURRENT_USER\\/i, "HKCU\\").replace(/^HKEY_LOCAL_MACHINE\\/i, "HKLM\\");
        _sendCleanProg(ev, 84, "Đang dọn khóa Registry Uninstall…", shortReg || "Uninstall Key");
        await new Promise((r) => setTimeout(r, 180));
        if (appInfo.reg) {
          try { await _runPs("if (Test-Path '" + String(appInfo.reg).replace(/'/g, "''") + "') { Remove-Item -LiteralPath '" + String(appInfo.reg).replace(/'/g, "''") + "' -Recurse -Force -ErrorAction SilentlyContinue }", 10000); } catch {}
        }
        _sendCleanProg(ev, 92, "Đang dọn Cache hệ thống & Zalo sau khi gỡ…", _cOs.tmpdir());
        const tc = await _wipeSlow(ev, [_cOs.tmpdir()], 92, 98, "Dọn Cache");
        removed += tc.removed; freed += tc.freed;
        try { if (_cSess && _cSess.defaultSession) await _cSess.defaultSession.clearCache(); } catch {}
        _appsCache = null;
        const appBytes = Math.round((Number(appInfo.sizeMb) || 0) * 1048576);
        _sendCleanProg(ev, 100, "Đã gỡ sạch chính xác " + appInfo.name + " & dọn Cache!", shortReg);
        return { ok: true, removed, freed, appBytes, appName: appInfo.name };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });

    _cIpc.handle("rb-clean-deep", async (ev) => {
      try {
        if (!(await _checkAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới Auto Clean sạch 100% được!" };
        let totalRemoved = 0, totalFreed = 0;
        const cats = _collectTargets();
        const catKeys = Object.keys(cats);
        for (let i = 0; i < catKeys.length; i++) {
          const k = catKeys[i];
          const sP = 6 + i * 10;
          _sendCleanProg(ev, sP, "Đang quét mục Zalo [" + k + "]…", (cats[k] || [])[0] || "Trống");
          await new Promise((r) => setTimeout(r, 160));
          const r = await _wipeSlow(ev, cats[k] || [], sP, sP + 9, "Dọn [" + k + "]");
          totalRemoved += r.removed; totalFreed += r.freed;
        }
        _sendCleanProg(ev, 60, "Đang xả Cache trình duyệt Zalo…", "Default Session & persist:zalo");
        await new Promise((r) => setTimeout(r, 160));
        try { if (_cSess && _cSess.defaultSession) await _cSess.defaultSession.clearCache(); } catch {}
        try { if (_cSess && typeof _cSess.fromPartition === "function") await _cSess.fromPartition("persist:zalo").clearCache(); } catch {}

        const sysDirs = [_cOs.tmpdir(), "C:\\Windows\\Temp", _cPath.join(process.env.LOCALAPPDATA || "", "CrashDumps")];
        for (let j = 0; j < sysDirs.length; j++) {
          const sP = 65 + j * 9;
          _sendCleanProg(ev, sP, "Đang dọn Cache / Temp hệ thống…", sysDirs[j]);
          await new Promise((r) => setTimeout(r, 160));
          if (sysDirs[j] && _cFs.existsSync(sysDirs[j])) {
            const r = await _wipeSlow(ev, [sysDirs[j]], sP, sP + 8, "Dọn Cache");
            totalRemoved += r.removed; totalFreed += r.freed;
          }
        }
        _sendCleanProg(ev, 95, "Đang làm trống Thùng rác (Recycle Bin)…", "Clear-RecycleBin");
        try { await _runPs("Clear-RecycleBin -Force -ErrorAction SilentlyContinue", 15000); } catch {}
        _sendCleanProg(ev, 100, "Hoàn tất Dọn Cache & Clean 100%!", totalRemoved + " tệp đã dọn");
        return { ok: true, removed: totalRemoved, freed: totalFreed };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });
  }
} catch {}
/* /rb-clean-main */
`;

function 注入清理预加载(source) {
  let out = String(source || "")
    .replace(/\n?\/\* rb-clean-preload \*\/[\s\S]*?\/\* \/rb-clean-preload \*\/\n?/g, "")
    .replace(/\n?\/\* rb-clean-preload \*\/[\s\S]*?(?=\/\* rb-|$)/g, "");
  return 注入迁移预加载(out + CLEAN_PRELOAD_SNIPPET);
}

function 注入清理引导(source) {
  let out = String(source || "")
    .replace(/\n?\/\* rb-clean-main \*\/[\s\S]*?\/\* \/rb-clean-main \*\/\n?/g, "")
    .replace(/\n?\/\* rb-clean-main \*\/[\s\S]*?(?=\/\* rb-|const handleEntryCompactApp|["']use strict["']|$)/g, "");
  return 注入迁移引导(CLEAN_MAIN_SNIPPET + out);
}

module.exports = { 注入清理预加载, 注入清理引导 };
