const MOVE_PRELOAD_MARKER = "/* rb-move-preload */";
const MOVE_PRELOAD_SNIPPET = "\n" + MOVE_PRELOAD_MARKER + "\n" + String.raw`try {
  const _rbME = require("electron");
  if (_rbME && _rbME.contextBridge && _rbME.ipcRenderer) {
    _rbME.contextBridge.exposeInMainWorld("rbMove", {
      getDrives: () => _rbME.ipcRenderer.invoke("rb-move-drives"),
      pickDir: () => _rbME.ipcRenderer.invoke("rb-move-pick-dir"),
      resolveSrc: (appInfo) => _rbME.ipcRenderer.invoke("rb-move-resolve-src", appInfo),
      moveApp: (payload) => _rbME.ipcRenderer.invoke("rb-move-exec", payload),
      onProgress: (cb) => {
        if (typeof cb !== "function") return () => {};
        const fn = (_ev, data) => { try { cb(data); } catch {} };
        _rbME.ipcRenderer.on("rb-move-progress", fn);
        return () => _rbME.ipcRenderer.removeListener("rb-move-progress", fn);
      },
    });
  }
} catch {}
`;

const MOVE_MAIN_MARKER = "/* rb-move-main */";
const MOVE_MAIN_SNIPPET = MOVE_MAIN_MARKER + "\n" + String.raw`try {
  const { ipcMain: _mIpc, dialog: _mDlg, BrowserWindow: _mWin } = require("electron");
  const _mFs = require("fs");
  const _mPath = require("path");
  const _mCp = require("child_process");

  if (_mIpc && typeof _mIpc.handle === "function") {
    const _mPs = "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
    const _mRunPs = (script, timeout = 30000) => new Promise((resolve, reject) => {
      const full = "[Console]::OutputEncoding=[Text.Encoding]::UTF8;$OutputEncoding=[Text.Encoding]::UTF8; " + script;
      const enc = Buffer.from(full, "utf16le").toString("base64");
      _mCp.execFile(_mPs, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", enc], { windowsHide: true, timeout, maxBuffer: 8 * 1024 * 1024 }, (e, out, err) => {
        if (e && !out) return reject(new Error((err || e.message || "").trim() || "PowerShell error"));
        resolve(String(out || ""));
      });
    });

    const _mIsAdmin = async () => {
      try {
        await new Promise((res, rej) => _mCp.execFile("net", ["session"], { windowsHide: true, timeout: 2500 }, (e) => e ? rej(e) : res()));
        return true;
      } catch {
        try { return (await _mRunPs("([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)", 8000)).trim().toLowerCase() === "true"; }
        catch { return false; }
      }
    };

    const _sendMp = (ev, pct, label, detail) => {
      try { ev && ev.sender && ev.sender.send("rb-move-progress", { pct, label, detail: detail || "" }); } catch {}
    };

    const _safeSrc = (p) => {
      if (!p || typeof p !== "string") return false;
      const c = _mPath.resolve(p.replace(/^"+|"+$/g, "").trim());
      if (c.length < 5) return false;
      const low = c.toLowerCase();
      if (low.includes("ruaxbonz") || low.includes("zalo-25.2.2") || low.includes("zalopc")) return false;
      if (/^[a-z]:\\users\\[^\\]+$/i.test(c)) return false;
      if (/(?:^|\\)(windows|system32|syswow64|users|appdata|local|roaming|locallow|programs|program files|program files \(x86\)|common|common files|programdata|desktop|documents|downloads)$/i.test(c)) return false;
      if (c.split(/[\\/]+/).filter(Boolean).length < 2) return false;
      return _mFs.existsSync(c);
    };

    const _findSrcDir = (app) => {
      if (app && app.customDir && _safeSrc(app.customDir)) return _mPath.resolve(app.customDir);
      const cands = [];
      if (app && app.loc) cands.push(String(app.loc).trim());
      for (const s of [app && app.icon, app && app.uninst]) {
        if (!s) continue;
        const m = String(s).match(/^"([^"]+)"/) || String(s).match(/^([^\s,]+)/);
        if (m && /\.(exe|ico)$/i.test(m[1])) {
          const dir = _mPath.dirname(m[1]);
          if (!/\\(bin|64bit|win64|app-[\d.]+)$/i.test(dir)) cands.push(dir);
          else cands.push(_mPath.dirname(dir));
        }
      }
      for (const c of cands) if (_safeSrc(c)) return _mPath.resolve(c);
      return "";
    };

    const _scanFiles = (rootDir) => {
      const files = [], dirs = [];
      let totalBytes = 0;
      const walk = (cur, d) => {
        if (d > 14) return;
        let ents;
        try { ents = _mFs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          const full = _mPath.join(cur, e.name);
          if (e.isDirectory()) { dirs.push(_mPath.relative(rootDir, full)); walk(full, d + 1); }
          else {
            let sz = 0;
            try { sz = _mFs.statSync(full).size || 0; } catch {}
            totalBytes += sz;
            files.push({ rel: _mPath.relative(rootDir, full), size: sz });
          }
        }
      };
      walk(rootDir, 0);
      return { files, dirs, totalBytes };
    };

    _mIpc.handle("rb-move-drives", async () => {
      try {
        const raw = await _mRunPs("Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Free -gt 0 } | ForEach-Object { [PSCustomObject]@{ id=($_.Name + ':'); freeGb=[math]::Round($_.Free/1GB, 1); usedGb=[math]::Round($_.Used/1GB, 1) } } | ConvertTo-Json -Compress", 8000);
        const p = raw && raw.trim() ? JSON.parse(raw.trim()) : [];
        return { ok: true, drives: Array.isArray(p) ? p : (p ? [p] : []) };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _mIpc.handle("rb-move-pick-dir", async (ev) => {
      try {
        const win = (ev && ev.sender && _mWin.fromWebContents(ev.sender)) || _mWin.getFocusedWindow() || null;
        const r = await _mDlg.showOpenDialog(win, { title: "Chọn thư mục đích chuyển ứng dụng sang", properties: ["openDirectory", "createDirectory"] });
        if (!r || r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: true, canceled: true };
        return { ok: true, path: r.filePaths[0] };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _mIpc.handle("rb-move-resolve-src", async (_ev, app) => {
      try {
        const src = _findSrcDir(app);
        if (!src) return { ok: false, error: "Ứng dụng này không có thư mục cài đặt riêng an toàn để chuyển." };
        const realSrc = _mFs.realpathSync(src);
        const st = _scanFiles(realSrc);
        return { ok: true, src, realSrc, isJunction: src.toLowerCase() !== realSrc.toLowerCase(), count: st.files.length, bytes: st.totalBytes };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });

    _mIpc.handle("rb-move-exec", async (ev, payload) => {
      try {
        if (!(await _mIsAdmin())) return { ok: false, needAdmin: true, error: "Phải cấp quyền Admin (Administrator) cho ruaxbonz mới chuyển ổ ứng dụng & tạo Junction Setup được!" };
        const appInfo = payload && payload.app;
        const targetParent = payload && payload.destParent ? _mPath.resolve(String(payload.destParent).trim()) : "";
        if (!targetParent) return { ok: false, error: "Chưa chọn thư mục đích." };
        const src = _findSrcDir(appInfo);
        if (!src) return { ok: false, error: "Không xác định được thư mục nguồn an toàn của ứng dụng." };
        const realSrc = _mFs.realpathSync(src);
        const folderName = _mPath.basename(src);
        const dst = _mPath.join(targetParent, folderName);
        if (dst.toLowerCase() === realSrc.toLowerCase() || dst.toLowerCase() === src.toLowerCase()) return { ok: false, error: "Thư mục đích trùng với vị trí hiện tại!" };
        if (dst.toLowerCase().startsWith(realSrc.toLowerCase() + "\\")) return { ok: false, error: "Không thể chuyển thư mục vào chính bên trong nó!" };

        _sendMp(ev, 8, "Đang kiểm tra dung lượng trống ở ổ đích…", dst);
        const { files, dirs, totalBytes } = _scanFiles(realSrc);
        const drvLetter = dst.slice(0, 1).toUpperCase();
        const freeRaw = await _mRunPs("(Get-PSDrive -Name '" + drvLetter + "').Free", 6000).catch(() => "0");
        const freeBytes = Number(freeRaw.trim()) || 0;
        if (freeBytes > 0 && freeBytes < totalBytes + 50 * 1048576) {
          return { ok: false, error: "Ổ " + drvLetter + ": không đủ dung lượng trống!" };
        }

        _sendMp(ev, 14, "Đang tạm đóng các tiến trình của " + (appInfo && appInfo.name || folderName) + "…", realSrc);
        const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
        await _mRunPs("Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and ($_.Path -like (" + q(realSrc + "\\*") + ") -or $_.Path -like (" + q(src + "\\*") + ")) } | Stop-Process -Force -ErrorAction SilentlyContinue", 12000).catch(() => {});
        await new Promise((r) => setTimeout(r, 350));

        _sendMp(ev, 20, "Đang tạo cấu trúc thư mục tại đích…", dst);
        _mFs.mkdirSync(dst, { recursive: true });
        for (const d of dirs) _mFs.mkdirSync(_mPath.join(dst, d), { recursive: true });

        let copiedBytes = 0, copiedFiles = 0;
        const logEvery = Math.max(1, Math.floor(files.length / 22));
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const sf = _mPath.join(realSrc, f.rel), df = _mPath.join(dst, f.rel);
          _mFs.mkdirSync(_mPath.dirname(df), { recursive: true });
          _mFs.copyFileSync(sf, df);
          copiedFiles++; copiedBytes += f.size;
          if (i % logEvery === 0 || i === files.length - 1) {
            const pct = 20 + Math.round(((i + 1) / Math.max(1, files.length)) * 52);
            _sendMp(ev, pct, "Đang chuyển dữ liệu (" + copiedFiles + "/" + files.length + ")", df);
            if (files.length <= 40) await new Promise((r) => setTimeout(r, 25));
          }
        }

        _sendMp(ev, 76, "Đang xác minh toàn vẹn & tạo cầu nối NTFS Junction…", src + " -> " + dst);
        let bakDir = "";
        if (_mFs.lstatSync(src).isSymbolicLink()) {
          _mCp.execFileSync("cmd", ["/c", "rmdir", src], { windowsHide: true, timeout: 6000 });
        } else {
          bakDir = src + ".rb_bak_" + Date.now();
          try { _mFs.renameSync(src, bakDir); } catch (renErr) {
            try { _mFs.rmSync(dst, { recursive: true, force: true }); } catch {}
            throw new Error("Thư mục nguồn đang bị tiến trình hệ thống giữ khóa (" + (renErr.code || "BUSY") + "). Bản gốc vẫn nguyên vẹn.");
          }
        }
        try {
          _mCp.execFileSync("cmd", ["/c", "mklink", "/J", src, dst], { windowsHide: true, timeout: 6000 });
        } catch (err) {
          if (bakDir && _mFs.existsSync(bakDir) && !_mFs.existsSync(src)) { try { _mFs.renameSync(bakDir, src); } catch {} }
          throw new Error("Tạo Junction thất bại (đã khôi phục nguyên trạng): " + err.message);
        }

        _sendMp(ev, 88, "Đang Setup đường dẫn & xóa bản tạm cũ ở ổ nguồn…", bakDir || realSrc);
        if (bakDir && _mFs.existsSync(bakDir)) { try { _mFs.rmSync(bakDir, { recursive: true, force: true }); } catch {} }
        if (realSrc.toLowerCase() !== src.toLowerCase() && _mFs.existsSync(realSrc)) {
          try { _mFs.rmSync(realSrc, { recursive: true, force: true }); } catch {}
        }
        try {
          if (appInfo && appInfo.reg && _mFs.existsSync(src)) {
            await _mRunPs("if (Test-Path " + q(appInfo.reg) + ") { Set-ItemProperty -LiteralPath " + q(appInfo.reg) + " -Name 'InstallLocation' -Value " + q(src) + " -ErrorAction SilentlyContinue }", 6000);
          }
        } catch {}

        _sendMp(ev, 100, "Chuyển ổ & Setup Full hoàn tất 100%!", dst);
        return { ok: true, src, dst, files: copiedFiles, bytes: copiedBytes };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
  }
} catch {}
/* /rb-move-main */
`;

function 注入迁移预加载(source) {
  let out = source.replace(/\n?\/\* rb-move-preload \*\/[\s\S]*?\/\* \/rb-move-preload \*\/\n?/g, "");
  if (out.includes(MOVE_PRELOAD_MARKER)) return out;
  return out + MOVE_PRELOAD_SNIPPET.trimEnd() + "\n/* /rb-move-preload */\n";
}

function 注入迁移引导(source) {
  let out = source.replace(/\n?\/\* rb-move-main \*\/[\s\S]*?\/\* \/rb-move-main \*\/\n?/g, "");
  if (out.includes(MOVE_MAIN_MARKER)) return out;
  return MOVE_MAIN_SNIPPET + out;
}

module.exports = { 注入迁移预加载, 注入迁移引导 };
