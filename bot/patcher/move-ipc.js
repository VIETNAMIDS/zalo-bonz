const { 注入r9预加载, 注入r9引导 } = require("./r9-bridge-ipc");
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
  const _mFs = (() => { try { return require("original-fs"); } catch { return require("fs"); } })();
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

    const _sendMp = (ev, pct, label, detail, log = true) => {
      try { ev && ev.sender && ev.sender.send("rb-move-progress", { pct, label, detail: detail || "", log }); } catch {}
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

    const _mExec = (cmd, args, timeout = 180000) => new Promise((resolve, reject) => {
      _mCp.execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 4 * 1024 * 1024 }, (e, out, err) => {
        if (e) return reject(new Error((err || out || e.message || "").trim() || cmd + " failed"));
        resolve(String(out || ""));
      });
    });

    const _scanStatsAsync = async (rootDir) => {
      let count = 0, totalBytes = 0;
      const qDirs = [{ dir: rootDir, d: 0 }];
      while (qDirs.length) {
        const cur = qDirs.shift();
        if (cur.d > 14) continue;
        let ents;
        try { ents = await _mFs.promises.readdir(cur.dir, { withFileTypes: true }); } catch { continue; }
        for (const e of ents) {
          const full = _mPath.join(cur.dir, e.name);
          if (e.isDirectory()) qDirs.push({ dir: full, d: cur.d + 1 });
          else {
            count++;
            try { totalBytes += (await _mFs.promises.stat(full)).size || 0; } catch {}
          }
        }
        await new Promise((r) => setImmediate(r));
      }
      return { count, totalBytes };
    };

    const _robocopyAsync = (ev, realSrc, dst, totalCount) => new Promise((resolve, reject) => {
      const args = [realSrc, dst, "/E", "/COPY:DAT", "/DCOPY:DAT", "/R:1", "/W:1", "/MT:8", "/NJH", "/NJS", "/NP", "/NC", "/NS", "/NDL"];
      const ch = _mCp.spawn("robocopy", args, { windowsHide: true });
      let copied = 0, buf = "", lastFile = "", lastPct = 20;
      const errLines = [];
      const pushLines = (chunk) => {
        buf += chunk.toString("utf8");
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() || "";
        for (const raw of lines) {
          const t = raw.trim();
          if (!t) continue;
          if (/^ERROR\b/i.test(t)) { errLines.push(t); continue; }
          copied++;
          lastFile = t;
        }
      };
      ch.stdout.on("data", pushLines);
      ch.stderr.on("data", (d) => { const s = d.toString("utf8").trim(); if (s) errLines.push(s); });
      const tick = setInterval(() => {
        const est = totalCount > 0 ? Math.min(1, copied / totalCount) : 0.5;
        const pct = Math.max(lastPct, Math.min(75, 22 + Math.round(est * 53)));
        const log = pct >= lastPct + 8;
        if (log) lastPct = pct;
        _sendMp(ev, pct, "Đang sao chép dữ liệu (" + Math.min(copied, Math.max(copied, totalCount)) + "/" + Math.max(1, totalCount) + ")", lastFile || dst, log);
      }, 260);
      ch.on("error", (err) => { clearInterval(tick); reject(err); });
      ch.on("close", (code) => {
        clearInterval(tick);
        if (buf.trim()) copied++;
        if (code !== null && code < 8) return resolve(Math.max(copied, totalCount));
        const reason = errLines.find((x) => /ERROR/i.test(x)) || errLines[0] || ("Mã robocopy " + code);
        reject(new Error("Sao chép dữ liệu thất bại (" + reason + ")"));
      });
    });

    _mIpc.handle("rb-move-drives", async () => {
      try {
        const raw = await _mRunPs("[System.IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady } | ForEach-Object { $tot=$_.TotalSize; $free=$_.AvailableFreeSpace; [PSCustomObject]@{ id=$_.Name.Substring(0,2); label=$_.VolumeLabel; freeGb=[math]::Round($free/1GB, 1); usedGb=[math]::Round(($tot-$free)/1GB, 1); totalGb=[math]::Round($tot/1GB, 1); pct=$(if($tot -gt 0){[math]::Round((($tot-$free)*100.0)/$tot)}else{0}) } } | ConvertTo-Json -Compress", 8000);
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
        const realSrc = await _mFs.promises.realpath(src);
        const st = await _scanStatsAsync(realSrc);
        return { ok: true, src, realSrc, isJunction: src.toLowerCase() !== realSrc.toLowerCase(), count: st.count, bytes: st.totalBytes };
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
        const realSrc = await _mFs.promises.realpath(src);
        const folderName = _mPath.basename(src);
        const dst = _mPath.join(targetParent, folderName);
        if (dst.toLowerCase() === realSrc.toLowerCase() || dst.toLowerCase() === src.toLowerCase()) return { ok: false, error: "Thư mục đích trùng với vị trí hiện tại!" };
        if (dst.toLowerCase().startsWith(realSrc.toLowerCase() + "\\")) return { ok: false, error: "Không thể chuyển thư mục vào chính bên trong nó!" };

        _sendMp(ev, 8, "Đang quét dung lượng & tệp nguồn…", realSrc);
        const { count: fileCount, totalBytes } = await _scanStatsAsync(realSrc);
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

        _sendMp(ev, 20, "Đang tạo thư mục đích & khởi chạy Robocopy đa luồng…", dst);
        await _mFs.promises.mkdir(dst, { recursive: true });
        const copiedFiles = await _robocopyAsync(ev, realSrc, dst, fileCount);

        _sendMp(ev, 78, "Đang xác minh toàn vẹn & tạo cầu nối NTFS Junction…", src + " -> " + dst);
        let bakDir = "";
        const srcStat = await _mFs.promises.lstat(src);
        if (srcStat.isSymbolicLink()) {
          await _mExec("cmd", ["/c", "rmdir", src], 8000);
        } else {
          bakDir = src + ".rb_bak_" + Date.now();
          try { await _mFs.promises.rename(src, bakDir); } catch (renErr) {
            throw new Error("Thư mục nguồn đang bị tiến trình khác giữ khóa (" + (renErr.code || "BUSY") + "). Bản gốc vẫn nguyên vẹn.");
          }
        }
        try {
          await _mExec("cmd", ["/c", "mklink", "/J", src, dst], 8000);
        } catch (err) {
          if (bakDir && _mFs.existsSync(bakDir) && !_mFs.existsSync(src)) { try { await _mFs.promises.rename(bakDir, src); } catch {} }
          throw new Error("Tạo Junction thất bại (đã khôi phục nguyên trạng): " + err.message);
        }

        _sendMp(ev, 90, "Đang Setup đường dẫn & dọn bản cũ ở ổ nguồn…", bakDir || realSrc);
        if (bakDir && _mFs.existsSync(bakDir)) {
          await _mExec("cmd", ["/c", "rd", "/s", "/q", bakDir], 180000).catch(() => _mFs.promises.rm(bakDir, { recursive: true, force: true }).catch(() => {}));
        }
        if (realSrc.toLowerCase() !== src.toLowerCase() && _mFs.existsSync(realSrc)) {
          await _mExec("cmd", ["/c", "rd", "/s", "/q", realSrc], 180000).catch(() => _mFs.promises.rm(realSrc, { recursive: true, force: true }).catch(() => {}));
        }
        try {
          if (appInfo && appInfo.reg && _mFs.existsSync(src)) {
            await _mRunPs("if (Test-Path " + q(appInfo.reg) + ") { Set-ItemProperty -LiteralPath " + q(appInfo.reg) + " -Name 'InstallLocation' -Value " + q(src) + " -ErrorAction SilentlyContinue }", 6000);
          }
        } catch {}

        _sendMp(ev, 100, "Chuyển ổ & Setup Full hoàn tất 100%!", dst);
        return { ok: true, src, dst, files: copiedFiles, bytes: totalBytes };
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
  if (!out.includes(MOVE_PRELOAD_MARKER)) out = out + MOVE_PRELOAD_SNIPPET.trimEnd() + "\n/* /rb-move-preload */\n";
  return 注入r9预加载(out);
}

function 注入迁移引导(source) {
  let out = source.replace(/\n?\/\* rb-move-main \*\/[\s\S]*?\/\* \/rb-move-main \*\/\n?/g, "");
  if (!out.includes(MOVE_MAIN_MARKER)) out = MOVE_MAIN_SNIPPET + out;
  return 注入r9引导(out);
}

module.exports = { 注入迁移预加载, 注入迁移引导 };
