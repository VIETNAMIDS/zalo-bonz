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

    const _collectTargets = () => {
      const localApp = process.env.LOCALAPPDATA || _cPath.join(_cOs.homedir(), "AppData", "Local");
      const roamApp = process.env.APPDATA || _cPath.join(_cOs.homedir(), "AppData", "Roaming");
      const zaloLocal = _cPath.join(localApp, "ZaloPC");
      const zaloRoam = _cPath.join(roamApp, "ZaloData");
      const cats = { images: [], voice: [], link: [], sticker: [], cache: [] };
      const pushIf = (k, p) => { try { if (p && _cFs.existsSync(p)) cats[k].push(p); } catch {} };

      try {
        if (_cFs.existsSync(zaloLocal)) {
          for (const entry of _cFs.readdirSync(zaloLocal, { withFileTypes: true })) {
            if (!entry.isDirectory()) continue;
            const d = _cPath.join(zaloLocal, entry.name);
            if (/^\d+$/.test(entry.name)) {
              const dl = _cPath.join(d, "ZaloDownloads");
              pushIf("images", _cPath.join(dl, "picture"));
              pushIf("images", _cPath.join(dl, "fileThumb"));
              pushIf("voice", _cPath.join(dl, "voice"));
              pushIf("link", _cPath.join(dl, "richThumb"));
              pushIf("link", _cPath.join(dl, "zinstant"));
              pushIf("link", _cPath.join(dl, "fileNoise"));
              pushIf("sticker", _cPath.join(d, "sticker"));
              pushIf("cache", _cPath.join(dl, "Cache"));
              pushIf("cache", _cPath.join(dl, ".rescache"));
              pushIf("cache", _cPath.join(dl, "video"));
              pushIf("cache", _cPath.join(dl, "file"));
            } else if (["qos", "action", "update"].includes(entry.name)) {
              pushIf("cache", d);
            }
          }
        }
      } catch {}

      try {
        if (_cFs.existsSync(zaloRoam)) {
          pushIf("sticker", _cPath.join(zaloRoam, "tf-models", "stk_sug"));
          pushIf("link", _cPath.join(zaloRoam, "Service Worker"));
          pushIf("link", _cPath.join(zaloRoam, "Partitions", "zalo", "Service Worker"));
          for (const idbDir of [_cPath.join(zaloRoam, "IndexedDB"), _cPath.join(zaloRoam, "Partitions", "zalo", "IndexedDB")]) {
            if (_cFs.existsSync(idbDir)) {
              for (const e of _cFs.readdirSync(idbDir, { withFileTypes: true })) {
                if (e.isDirectory() && /^https_/i.test(e.name)) pushIf("link", _cPath.join(idbDir, e.name));
              }
            }
          }
          for (const sub of ["Cache", "Code Cache", "DawnCache", "GPUCache", "logs"]) {
            pushIf("cache", _cPath.join(zaloRoam, sub));
          }
          const pz = _cPath.join(zaloRoam, "Partitions", "zalo");
          if (_cFs.existsSync(pz)) {
            for (const e of _cFs.readdirSync(pz, { withFileTypes: true })) {
              if (e.isDirectory() && /^(Cache|Code Cache|DawnCache|GPUCache|old_DawnCache_|old_GPUCache_)/i.test(e.name)) {
                pushIf("cache", _cPath.join(pz, e.name));
              }
            }
          }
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

    const _wipeTarget = (target) => {
      let removed = 0, freed = 0;
      try {
        const rootSt = _cFs.statSync(target);
        if (!rootSt.isDirectory()) {
          _cFs.unlinkSync(target);
          return { removed: 1, freed: rootSt.size || 0 };
        }
      } catch { return { removed: 0, freed: 0 }; }
      const walkDel = (cur, removeSelf) => {
        let ents;
        try { ents = _cFs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          const full = _cPath.join(cur, e.name);
          if (e.isDirectory()) {
            walkDel(full, true);
            try { _cFs.rmdirSync(full); } catch {}
          } else {
            try {
              const sz = _cFs.statSync(full).size || 0;
              _cFs.unlinkSync(full);
              removed++;
              freed += sz;
            } catch {}
          }
        }
        if (removeSelf) {
          try { _cFs.rmSync(cur, { recursive: true, force: true }); } catch {}
        }
      };
      walkDel(target, false);
      return { removed, freed };
    };

    const _safeAppDir = (p) => {
      if (!p || typeof p !== "string") return false;
      const clean = _cPath.resolve(p.replace(/^"+|"+$/g, "").trim());
      if (clean.length < 10) return false;
      const low = clean.toLowerCase();
      if (low.includes("ruaxbonz") || low.includes("zalopc")) return false;
      const parts = clean.split(/[\\/]+/).filter(Boolean);
      if (parts.length < 3) return false;
      if (/^[a-z]:\\(windows|program files|program files \(x86\)|users|programdata|system volume information)$/i.test(clean)) return false;
      return _cFs.existsSync(clean);
    };

    _cIpc.handle("rb-clean-is-admin", async () => ({ ok: true, admin: await _checkAdmin() }));

    _cIpc.handle("rb-clean-relaunch-admin", async () => {
      try {
        const instDir = _cPath.resolve(_cPath.dirname(process.execPath), "..");
        const exe = _cFs.existsSync(_cPath.join(instDir, "Zalo.exe")) ? _cPath.join(instDir, "Zalo.exe") : process.execPath;
        const psFile = _cPath.join(_cOs.tmpdir(), "rb_uac_relaunch.ps1");
        const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
        const script = [
          "Start-Sleep -Milliseconds 350",
          "for ($i = 0; $i -lt 30; $i++) {",
          "  $p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue",
          "  if (-not $p) { break }",
          "  if ($i -ge 2) { $p | Stop-Process -Force -ErrorAction SilentlyContinue }",
          "  Start-Sleep -Milliseconds 200",
          "}",
          "Start-Sleep -Milliseconds 250",
          "Start-Process -FilePath " + q(exe) + " -WorkingDirectory " + q(instDir),
          "Remove-Item -LiteralPath " + q(psFile) + " -Force -ErrorAction SilentlyContinue"
        ].join("\r\n");
        _cFs.writeFileSync(psFile, "\uFEFF" + script, "utf8");
        const launch = "Start-Process -FilePath " + q(_psExe) + " -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File'," + q(psFile) + ") -Verb RunAs -ErrorAction Stop";
        await _runPs(launch, 60000);
        setTimeout(() => { try { _cApp.exit(0); } catch {} }, 150);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : "Đã hủy cấp quyền Admin (UAC)." };
      }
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
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _cIpc.handle("rb-clean-zalo", async (ev, keys) => {
      try {
        if (!(await _checkAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới xóa được!" };
        const sel = Array.isArray(keys) ? keys.filter((k) => ["images", "voice", "link", "sticker", "cache"].includes(k)) : [];
        if (!sel.length) return { ok: false, error: "Chưa chọn mục nào để xóa." };
        const cats = _collectTargets();
        let totalRemoved = 0, totalFreed = 0;
        const stepSize = 85 / Math.max(1, sel.length);
        for (let i = 0; i < sel.length; i++) {
          const k = sel[i];
          const dirs = cats[k] || [];
          _sendCleanProg(ev, Math.round(5 + i * stepSize), "Đang dọn mục [" + k + "] (" + dirs.length + " thư mục)…", dirs[0] || "Không có thư mục");
          for (const dir of dirs) {
            const r = _wipeTarget(dir);
            totalRemoved += r.removed;
            totalFreed += r.freed;
            _sendCleanProg(ev, Math.round(5 + (i + 0.6) * stepSize), (r.removed > 0 ? "Đã xóa " + r.removed + " tệp" : "Đã kiểm tra sạch") + " tại:", dir);
          }
          await new Promise((r) => setTimeout(r, 90));
        }
        if (sel.includes("cache") || sel.includes("link")) {
          _sendCleanProg(ev, 93, "Đang xả Cache phiên Chromium…", "Default Session & persist:zalo");
          try { if (_cSess && _cSess.defaultSession) await _cSess.defaultSession.clearCache(); } catch {}
          try { if (_cSess && typeof _cSess.fromPartition === "function") await _cSess.fromPartition("persist:zalo").clearCache(); } catch {}
        }
        _sendCleanProg(ev, 100, "Đã dọn sạch 100% dữ liệu Zalo!", totalRemoved + " tệp");
        return { ok: true, removed: totalRemoved, freed: totalFreed };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _cIpc.handle("rb-clean-apps", async () => {
      try {
        const admin = await _checkAdmin();
        const ps = [
          "$paths = @('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*')",
          "$list = Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and ($_.UninstallString -or $_.QuietUninstallString) -and $_.SystemComponent -ne 1 } | ForEach-Object {",
          "  [PSCustomObject]@{ name=$_.DisplayName; ver=$_.DisplayVersion; pub=$_.Publisher; sizeMb=[math]::Round(([double]($_.EstimatedSize))/1024,1); uninst=$_.UninstallString; quiet=$_.QuietUninstallString; loc=$_.InstallLocation; icon=$_.DisplayIcon; reg=$_.PSPath }",
          "} | Sort-Object name -Unique",
          "$list | ConvertTo-Json -Depth 2 -Compress"
        ].join("\n");
        const raw = await _runPs(ps, 20000);
        const parsed = raw && raw.trim() ? JSON.parse(raw.trim()) : [];
        const apps = Array.isArray(parsed) ? parsed : (parsed ? [parsed] : []);
        return { ok: true, admin, apps };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    const _iconCache = new Map();
    _cIpc.handle("rb-clean-icons", async (_ev, items) => {
      try {
        const list = Array.isArray(items) ? items.slice(0, 48) : [];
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
            "  $cand = @($it.icon, $it.uninst) | Where-Object { $_ }",
            "  $exe = $null",
            "  foreach ($c in $cand) {",
            "    $p = ($c -replace '^\"([^\"]+)\".*','$1' -replace ',\\s*-?\\d+\\s*$','').Trim().Trim('\"')",
            "    if ($p -match '\\.(exe|ico)$' -and (Test-Path -LiteralPath $p -PathType Leaf)) { $exe = $p; break }",
            "  }",
            "  if (-not $exe -and $it.loc -and (Test-Path -LiteralPath $it.loc -PathType Container)) {",
            "    $f = Get-ChildItem -LiteralPath $it.loc -Filter '*.exe' -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch 'unins|crash|update' } | Select-Object -First 1",
            "    if ($f) { $exe = $f.FullName }",
            "  }",
            "  if ($exe) {",
            "    try {",
            "      $ic = [System.Drawing.Icon]::ExtractAssociatedIcon($exe)",
            "      if ($ic) {",
            "        $bmp = New-Object System.Drawing.Bitmap(32, 32)",
            "        $g = [System.Drawing.Graphics]::FromImage($bmp)",
            "        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic",
            "        $g.DrawImage($ic.ToBitmap(), 0, 0, 32, 32)",
            "        $ms = New-Object IO.MemoryStream",
            "        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)",
            "        $res[$it.name] = 'data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray())",
            "        $ms.Dispose(); $g.Dispose(); $bmp.Dispose(); $ic.Dispose()",
            "      }",
            "    } catch {}",
            "  }",
            "}",
            "$res | ConvertTo-Json -Compress"
          ].join("\n");
          const raw = await _runPs(ps, 15000).catch(() => "");
          if (raw && raw.trim().startsWith("{")) {
            const parsed = JSON.parse(raw.trim());
            for (const [k, v] of Object.entries(parsed)) {
              _iconCache.set(k, v);
              out[k] = v;
            }
          }
          for (const it of todo) if (!_iconCache.has(it.name)) _iconCache.set(it.name, "");
        }
        return { ok: true, icons: out };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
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
        _sendCleanProg(ev, 64, "Đang rà soát & xóa tàn dư thư mục cài đặt…", appInfo.loc || "Không có InstallLocation");
        let freed = 0, removed = 0;
        if (_safeAppDir(appInfo.loc)) {
          const r = _wipeTarget(appInfo.loc);
          removed += r.removed; freed += r.freed;
          try { _cFs.rmSync(appInfo.loc, { recursive: true, force: true }); } catch {}
          _sendCleanProg(ev, 78, "Đã xóa thư mục cài đặt còn sót (" + r.removed + " tệp)", appInfo.loc);
        }
        const shortReg = String(appInfo.reg || "").replace(/^Microsoft\.PowerShell\.Core\\Registry::/i, "");
        _sendCleanProg(ev, 88, "Đang dọn khóa Registry Uninstall…", shortReg || "HKLM/HKCU Uninstall");
        if (appInfo.reg) {
          try { await _runPs("if (Test-Path '" + String(appInfo.reg).replace(/'/g, "''") + "') { Remove-Item -LiteralPath '" + String(appInfo.reg).replace(/'/g, "''") + "' -Recurse -Force -ErrorAction SilentlyContinue }", 10000); } catch {}
        }
        const appBytes = Math.round((Number(appInfo.sizeMb) || 0) * 1048576);
        _sendCleanProg(ev, 100, "Đã gỡ hoàn toàn " + appInfo.name + " & sạch 100%!", shortReg);
        return { ok: true, removed, freed, appBytes, appName: appInfo.name };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _cIpc.handle("rb-clean-deep", async (ev) => {
      try {
        if (!(await _checkAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới Auto Clean sạch 100% được!" };
        let totalRemoved = 0, totalFreed = 0;
        const cats = _collectTargets();
        const catKeys = Object.keys(cats);
        for (let i = 0; i < catKeys.length; i++) {
          const k = catKeys[i];
          const dirs = cats[k] || [];
          _sendCleanProg(ev, 10 + i * 9, "Đang dọn dữ liệu Zalo [" + k + "]…", dirs[0] || "");
          for (const d of dirs) {
            const r = _wipeTarget(d);
            totalRemoved += r.removed; totalFreed += r.freed;
            if (r.removed > 0) _sendCleanProg(ev, 12 + i * 9, "Đã dọn " + r.removed + " tệp tại:", d);
          }
        }
        _sendCleanProg(ev, 62, "Đang xả Cache trình duyệt Zalo…", "Default Session & persist:zalo");
        try { if (_cSess && _cSess.defaultSession) await _cSess.defaultSession.clearCache(); } catch {}
        try { if (_cSess && typeof _cSess.fromPartition === "function") await _cSess.fromPartition("persist:zalo").clearCache(); } catch {}

        const sysDirs = [_cOs.tmpdir(), "C:\\Windows\\Temp", _cPath.join(process.env.LOCALAPPDATA || "", "CrashDumps"), "C:\\Windows\\Prefetch"];
        for (let j = 0; j < sysDirs.length; j++) {
          _sendCleanProg(ev, 70 + j * 6, "Đang dọn rác Windows…", sysDirs[j]);
          if (sysDirs[j] && _cFs.existsSync(sysDirs[j])) {
            const r = _wipeTarget(sysDirs[j]);
            totalRemoved += r.removed; totalFreed += r.freed;
            _sendCleanProg(ev, 73 + j * 6, "Đã xóa " + r.removed + " tệp rác tại:", sysDirs[j]);
          }
        }
        _sendCleanProg(ev, 94, "Đang làm trống Thùng rác (Recycle Bin)…", "Clear-RecycleBin");
        try { await _runPs("Clear-RecycleBin -Force -ErrorAction SilentlyContinue", 15000); } catch {}
        _sendCleanProg(ev, 100, "Hoàn tất Auto Clean sạch 100%!", totalRemoved + " tệp đã dọn");
        return { ok: true, removed: totalRemoved, freed: totalFreed };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
  }
} catch {}
`;

function 注入清理预加载(source) {
  if (source.includes(CLEAN_PRELOAD_MARKER)) return source;
  return source + CLEAN_PRELOAD_SNIPPET;
}

function 注入清理引导(source) {
  if (source.includes(CLEAN_MAIN_MARKER)) return source;
  return CLEAN_MAIN_SNIPPET + source;
}

module.exports = { 注入清理预加载, 注入清理引导 };
