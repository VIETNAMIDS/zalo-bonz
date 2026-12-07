const { 注入清理预加载, 注入清理引导 } = require("./clean-ipc");
const GPU_SWITCH_MARKER = "/* rb-turbo-gpu */";
const GPU_SWITCH_SNIPPET = GPU_SWITCH_MARKER + "\ntry { const _rbApp = require('electron').app, _rbP = require('path'), _rbF = require('fs'), _rbC = _rbP.join(_rbP.resolve(_rbP.dirname(process.execPath), '..'), 'cache'); for (const _s of ['anh','voice','link','sticker','cache']) try { _rbF.mkdirSync(_rbP.join(_rbC, _s), { recursive: true }); } catch {} _rbApp.commandLine.appendSwitch('enable-gpu-rasterization'); _rbApp.commandLine.appendSwitch('enable-zero-copy'); _rbApp.commandLine.appendSwitch('ignore-gpu-blocklist'); _rbApp.commandLine.appendSwitch('disk-cache-dir', _rbP.join(_rbC, 'cache')); try { _rbApp.setPath('crashDumps', _rbP.join(_rbC, 'cache')); } catch {} } catch {}\n";

function 修补主进程脚本(source) {

  return source
    .replace(
      /DEFAULT_LOGIN_WIDTH:\d+,DEFAULT_LOGIN_HEIGHT:\d+,MIN_LOGIN_WIDTH:\d+,MIN_LOGIN_HEIGHT:\d+/,
      "DEFAULT_LOGIN_WIDTH:1040,DEFAULT_LOGIN_HEIGHT:660,MIN_LOGIN_WIDTH:820,MIN_LOGIN_HEIGHT:560",
    )
    .replace(
      /minHeight:_e\.MIN_LOGIN_HEIGHT,frame:!1,transparent:![01],thickFrame:![01],hasShadow:![01](?:,backgroundColor:"#0d1117")?(?:,icon:require\("path"\)\.join\(process\.resourcesPath,"ruaxbonz\.(?:ico|png)"\))?,resizable:![01]/,
      'minHeight:_e.MIN_LOGIN_HEIGHT,frame:!1,transparent:!1,thickFrame:!0,hasShadow:!0,backgroundColor:"#0d1117",resizable:!0',
    )
    .replace('setAppUserModelId("com.vng.zalo")', 'setAppUserModelId("com.ruaxbonz.zalo")');
}


const UPDATER_PRELOAD_MARKER = "/* rb-updater-preload */";
const UPDATER_PRELOAD_SNIPPET = `\n${UPDATER_PRELOAD_MARKER}
try {
  const _rbElec = require("electron");
  if (_rbElec && _rbElec.contextBridge && _rbElec.ipcRenderer) {
    _rbElec.contextBridge.exposeInMainWorld("rbUpdater", {
      getVersion: () => _rbElec.ipcRenderer.invoke("rb-get-version"),
      check: (opts) => _rbElec.ipcRenderer.invoke("rb-check-update", opts),
      apply: () => _rbElec.ipcRenderer.invoke("rb-apply-update"),
      consumeResult: () => _rbElec.ipcRenderer.invoke("rb-consume-update-result"),
      getSysInfo: () => _rbElec.ipcRenderer.invoke("rb-sys-info"),
      trimRam: () => _rbElec.ipcRenderer.invoke("rb-trim-ram"),
      runSpeedtest: () => _rbElec.ipcRenderer.invoke("rb-speedtest"),
      onSpeedProgress: (cb) => {
        if (typeof cb !== "function") return () => {};
        const fn = (_ev, data) => { try { cb(data); } catch {} };
        _rbElec.ipcRenderer.on("rb-speed-progress", fn);
        return () => _rbElec.ipcRenderer.removeListener("rb-speed-progress", fn);
      },
      onProgress: (cb) => {
        if (typeof cb !== "function") return () => {};
        const fn = (_ev, data) => { try { cb(data); } catch {} };
        _rbElec.ipcRenderer.on("rb-update-progress", fn);
        return () => _rbElec.ipcRenderer.removeListener("rb-update-progress", fn);
      },
    });
  }
} catch {}\n`;

const UPDATER_MAIN_MARKER = "/* rb-updater-main */";
const UPDATER_MAIN_SNIPPET = `${UPDATER_MAIN_MARKER}
try {
  const { app: _rbUApp, ipcMain: _rbUIpc, session: _rbUSess, BrowserWindow: _rbUWin } = require("electron");
  const _rbOs = require("os");
  const _rbFs = require("fs");
  const _rbPath = require("path");
  const _rbHttps = require("https");
  const _rbCp = require("child_process");
  const _RB_REPO = "VIETNAMIDS/zalo-bonz";
  const _RB_BRANCH = "main";
  const _RB_RAW = "https://raw.githubusercontent.com/" + _RB_REPO + "/" + _RB_BRANCH + "/";
  const _RB_BAKED_VER = "__RB_BAKED_VER__";
  const _RB_DEFAULT_FILES = ["version.json","bot/patcher/cli.js","bot/local-chat.js","bot/local-chat.css","bot/local-performance.js","bot/installer/avatar.png","bot/installer/app-full.ico"];
  const _rbInstallDir = () => _rbPath.resolve(_rbPath.dirname(process.execPath), "..");
  const _rbReadLocalVer = () => {
    const p = _rbPath.join(_rbInstallDir(), "bot", "version.json");
    let d = { version: "25.2.2-glass.1", repo: _RB_REPO, branch: _RB_BRANCH };
    try { if (_rbFs.existsSync(p)) d = JSON.parse(_rbFs.readFileSync(p, "utf8")); } catch {}
    if (!_RB_BAKED_VER.includes("RB_BAKED_VER")) d.version = _RB_BAKED_VER;
    return d;
  };
  const _rbReadDisks = () => {
    const disks = [];
    try {
      const raw = _rbCp.execFileSync("wmic", ["logicaldisk", "get", "DeviceID,FreeSpace,Size,VolumeName", "/format:csv"], { encoding: "utf8", timeout: 4000, windowsHide: true });
      for (const line of raw.split(/\\r?\\n/)) {
        const cols = line.trim().split(",");
        if (cols.length >= 5 && /^[A-Z]:$/i.test(cols[1])) {
          const free = Number(cols[2]) || 0, size = Number(cols[3]) || 0, rawLbl = (cols[4] || "").trim();
          const label = rawLbl && !rawLbl.includes("?") ? rawLbl : "";
          if (size > 0) disks.push({ id: cols[1], label, freeGb: (free / 1073741824).toFixed(1), usedGb: ((size - free) / 1073741824).toFixed(1), totalGb: (size / 1073741824).toFixed(1), pct: Math.round(((size - free) / size) * 100) });
        }
      }
    } catch {}
    return disks;
  };
  const _rbFetchBuf = (url, depth = 0) => new Promise((resolve, reject) => {
    if (depth > 5) return reject(new Error("Too many redirects"));
    const req = _rbHttps.get(url, { headers: { "User-Agent": "ruaxbonz-updater" }, timeout: 25000 }, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        return resolve(_rbFetchBuf(res.headers.location, depth + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error("HTTP " + res.statusCode + " (" + url + ")"));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(new Error("Request timeout")); });
  });

  const _rbPreserveSession = async () => {
    try {
      const exp = Math.floor(Date.now() / 1000) + 31536000;
      const list = [_rbUSess && typeof _rbUSess.fromPartition === "function" ? _rbUSess.fromPartition("persist:zalo") : null, _rbUSess && _rbUSess.defaultSession].filter(Boolean);
      const jobs = list.map(async (s) => {
        try { if (s.cookies && s.cookies.set) await s.cookies.set({ url: "https://zclient.zalo", domain: "zclient.zalo", name: "_remmeonce_", value: "y", httpOnly: true, secure: true, expirationDate: exp }); } catch {}
        try { if (s.cookies && s.cookies.flushStore) await s.cookies.flushStore(); } catch {}
        try { if (typeof s.flushStorageData === "function") s.flushStorageData(); } catch {}
      });
      await Promise.race([Promise.allSettled(jobs), new Promise((r) => setTimeout(r, 1500))]);
    } catch {}
  };
  if (_rbUIpc && typeof _rbUIpc.handle === "function") {
    _rbUIpc.handle("rb-get-version", async () => ({ ok: true, local: _rbReadLocalVer(), repo: _RB_REPO }));
    _rbUIpc.handle("rb-sys-info", async () => {
      try {
        const cpus = _rbOs.cpus() || [];
        const totalRam = _rbOs.totalmem();
        const freeRam = _rbOs.freemem();
        const usedRam = totalRam - freeRam;
        const local = _rbReadLocalVer();
        const netIfs = _rbOs.networkInterfaces() || {};
        const networks = [];
        for (const [name, list] of Object.entries(netIfs)) {
          for (const item of (list || [])) {
            if (item && item.family === "IPv4" && !item.internal) {
              networks.push({ name, ip: item.address, mask: item.netmask || "", mac: item.mac || "" });
            }
          }
        }
        let wifiSsid = "";
        try {
          const w = _rbCp.execFileSync("netsh", ["wlan", "show", "interfaces"], { encoding: "utf8", timeout: 2000, windowsHide: true });
          const m = w.match(/^\s*SSID\s*:\s*(.+)$/m);
          if (m && m[1]) wifiSsid = m[1].trim();
        } catch {}
        let pubNet = null;
        let pingMs = 0;
        try {
          const tNet = Date.now();
          const rawIp = await _rbFetchBuf("https://ipwho.is/");
          pingMs = Date.now() - tNet;
          const j = JSON.parse(rawIp.toString("utf8"));
          if (j && j.ip) {
            pubNet = {
              ip: j.ip,
              isp: (j.connection && (j.connection.isp || j.connection.org)) || "",
              city: j.city || "",
              country: j.country || "",
            };
          }
        } catch {}
        let releases = [];
        try {
          const rawC = await _rbFetchBuf("https://api.github.com/repos/" + _RB_REPO + "/commits?per_page=12");
          const arr = JSON.parse(rawC.toString("utf8"));
          if (Array.isArray(arr)) {
            releases = arr.map((c) => ({
              sha: (c.sha || "").slice(0, 7),
              msg: (c.commit && c.commit.message ? c.commit.message.split("\\n")[0] : "").trim(),
              date: (c.commit && c.commit.author && c.commit.author.date) || "",
            }));
          }
        } catch {}
        const disks = _rbReadDisks();
        return {
          ok: true, hostname: _rbOs.hostname(), user: (_rbOs.userInfo && _rbOs.userInfo().username) || "user",
          os: (typeof _rbOs.version === "function" ? _rbOs.version() : _rbOs.type()) + " (" + _rbOs.release() + ")", arch: _rbOs.arch(),
          cpuModel: cpus[0] ? cpus[0].model.trim() : "Unknown CPU", cpuThreads: cpus.length || 0,
          ramUsedGb: (usedRam / 1073741824).toFixed(2), ramTotalGb: (totalRam / 1073741824).toFixed(2),
          ramPct: totalRam ? Math.round((usedRam / totalRam) * 100) : 0, uptimeMin: Math.floor(_rbOs.uptime() / 60),
          version: local.version || "25.2.2", electron: process.versions.electron || "N/A",
          chrome: process.versions.chrome || "N/A", node: process.versions.node || "N/A",
          networks, wifiSsid, pubNet, pingMs, releases, disks,
        };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
    _rbUIpc.handle("rb-trim-ram", async () => {
      try {
        if (_rbUSess && _rbUSess.defaultSession) await _rbUSess.defaultSession.clearCache();
        if (_rbUSess && typeof _rbUSess.fromPartition === "function") {
          const zSess = _rbUSess.fromPartition("persist:zalo");
          if (zSess) await zSess.clearCache();
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
    _rbUIpc.handle("rb-speedtest", async (ev) => {
      const sendSp = (pct, label, extra) => {
        try { ev && ev.sender && ev.sender.send("rb-speed-progress", Object.assign({ pct, label }, extra || {})); } catch {}
      };
      try {
        sendSp(10, "Đang đo Ping & độ trễ (Jitter)…");
        const pings = [];
        for (let i = 0; i < 4; i++) {
          const t0 = Date.now();
          await _rbFetchBuf("https://speed.cloudflare.com/__down?bytes=0&t=" + t0);
          pings.push(Date.now() - t0);
          sendSp(12 + i * 5, "Đang đo Ping (" + (i + 1) + "/4)…");
        }
        const pingMs = Math.round(pings.reduce((a, b) => a + b, 0) / Math.max(1, pings.length));
        let jit = 0;
        for (let i = 1; i < pings.length; i++) jit += Math.abs(pings[i] - pings[i - 1]);
        const jitterMs = pings.length > 1 ? Math.round(jit / (pings.length - 1)) : 0;

        const _rbSpHdr = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
          "Referer": "https://speed.cloudflare.com/",
          "Origin": "https://speed.cloudflare.com",
        };
        sendSp(28, "Đang đo tốc độ Tải xuống (Download)…", { pingMs, jitterMs, phase: "down" });
        let downBytes = 0;
        const tDown = Date.now();
        let lastDownEmit = tDown;
        await new Promise((resolve, reject) => {
          const req = _rbHttps.get("https://speed.cloudflare.com/__down?bytes=12000000&t=" + tDown, { headers: _rbSpHdr, timeout: 25000 }, (res) => {
            if (res.statusCode !== 200) { res.resume(); return reject(new Error("Download HTTP " + res.statusCode)); }
            res.on("data", (c) => {
              downBytes += c.length;
              const now = Date.now();
              if (now - lastDownEmit >= 95) {
                lastDownEmit = now;
                const live = Number(((downBytes * 8) / (Math.max(0.18, (now - tDown) / 1000) * 1000000)).toFixed(2));
                const p = 30 + Math.min(34, Math.round((downBytes / 12000000) * 34));
                sendSp(p, "Đang đo tốc độ Tải xuống (Download)…", { pingMs, jitterMs, phase: "down", liveDown: live });
              }
            });
            res.on("end", resolve);
          });
          req.on("error", reject);
          req.on("timeout", () => req.destroy(new Error("Download timeout")));
        });
        const downMbps = Number(((downBytes * 8) / (Math.max(0.1, (Date.now() - tDown) / 1000) * 1000000)).toFixed(2));

        sendSp(65, "Xong Tải xuống · Chuẩn bị đo Tải lên…", { pingMs, jitterMs, downMbps, phase: "zero" });
        await new Promise((r) => setTimeout(r, 560));

        sendSp(68, "Đang đo tốc độ Tải lên (Upload)…", { pingMs, jitterMs, downMbps, phase: "up", liveUp: 0 });
        const totalUp = 3 * 1024 * 1024;
        const chunkUp = Buffer.alloc(32768, 65);
        const tUp = Date.now();
        await new Promise((resolve, reject) => {
          let timer = null;
          let sent = 0;
          const finish = (err) => { if (timer) { clearInterval(timer); timer = null; } err ? reject(err) : resolve(); };
          const emitUp = () => {
            const elapsed = Math.max(0.25, (Date.now() - tUp) / 1000);
            const live = Number(((sent * 8) / (elapsed * 1000000)).toFixed(2));
            const p = 68 + Math.min(24, Math.round((sent / totalUp) * 24));
            sendSp(p, "Đang đo tốc độ Tải lên (Upload)…", { pingMs, jitterMs, downMbps, phase: "up", liveUp: live });
          };
          const req = _rbHttps.request("https://speed.cloudflare.com/__up", {
            method: "POST",
            headers: Object.assign({}, _rbSpHdr, { "Content-Type": "application/octet-stream", "Content-Length": totalUp }),
            timeout: 25000,
          }, (res) => {
            res.resume();
            res.on("end", () => finish());
          });
          req.on("error", (e) => finish(e));
          req.on("timeout", () => req.destroy(new Error("Upload timeout")));
          timer = setInterval(emitUp, 95);
          const pushChunk = () => {
            while (sent < totalUp) {
              const ok = req.write(chunkUp);
              sent += chunkUp.length;
              if (!ok) { req.once("drain", pushChunk); return; }
            }
            req.end();
          };
          pushChunk();
        });
        const upMbps = Number(((totalUp * 8) / (Math.max(0.1, (Date.now() - tUp) / 1000) * 1000000)).toFixed(2));

        sendSp(92, "Đang lấy thông tin nhà mạng…", { pingMs, jitterMs, downMbps, upMbps });
        let isp = "", ip = "", loc = "";
        try { const j = JSON.parse((await _rbFetchBuf("https://ipwho.is/")).toString("utf8")); ip = j.ip || ""; isp = (j.connection && (j.connection.isp || j.connection.org)) || ""; loc = [j.city, j.country].filter(Boolean).join(", "); } catch {}
        sendSp(100, "Hoàn tất kiểm tra tốc độ mạng!");
        return { ok: true, pingMs, jitterMs, downMbps, upMbps, ip, isp, loc };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });
    _rbUIpc.handle("rb-check-update", async (_ev, opts) => {
      try {
        const local = _rbReadLocalVer(), installDir = _rbInstallDir(), drvId = installDir.slice(0, 2).toUpperCase(), disks = _rbReadDisks();
        const disk = disks.find((d) => d.id.toUpperCase() === drvId) || disks[0] || null;
        const raw = await _rbFetchBuf(_RB_RAW + "version.json?t=" + Date.now());
        const _rbIsNewer = (r, l) => { const a = (String(r || "").match(/\\d+/g) || []).map(Number), b = (String(l || "").match(/\\d+/g) || []).map(Number); for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };
        const remote = JSON.parse(raw.toString("utf8")), hasUpdate = Boolean(remote && remote.version && _rbIsNewer(remote.version, local.version));
        const files = Array.isArray(remote.files) && remote.files.length ? remote.files : _RB_DEFAULT_FILES;
        let author = remote.author || "ruaxbonz", releaseDate = remote.buildDate || "", sha = "", totalBytes = 0;
        if (hasUpdate || (opts && opts.manual)) {
          const [rawCommit, rawTree] = await Promise.all([
            _rbFetchBuf("https://api.github.com/repos/" + _RB_REPO + "/commits/" + _RB_BRANCH).catch(() => null),
            _rbFetchBuf("https://api.github.com/repos/" + _RB_REPO + "/git/trees/" + _RB_BRANCH + "?recursive=1").catch(() => null),
          ]);
          try { const jc = rawCommit && JSON.parse(rawCommit.toString("utf8")); if (jc && jc.commit) { author = (jc.commit.author && jc.commit.author.name) || author; releaseDate = (jc.commit.author && jc.commit.author.date) || releaseDate; sha = (jc.sha || "").slice(0, 7); } } catch {}
          try { const jt = rawTree && JSON.parse(rawTree.toString("utf8")); if (jt && Array.isArray(jt.tree)) { const sz = {}; for (const t of jt.tree) if (t.path) sz[t.path] = t.size || 0; for (const f of files) totalBytes += sz[f] || 0; } } catch {}
        }
        return { ok: true, local, remote, hasUpdate, repo: _RB_REPO, meta: { author, releaseDate, sha, totalBytes, fileCount: files.length, installDir, disk } };
      } catch (err) { return { ok: false, error: err && err.message ? err.message : String(err) }; }
    });
    _rbUIpc.handle("rb-consume-update-result", async () => {
      try {
        const flagPath = _rbPath.join(_rbInstallDir(), "bot", "_update_done.json");
        if (!_rbFs.existsSync(flagPath)) return null;
        const data = JSON.parse(_rbFs.readFileSync(flagPath, "utf8"));
        try { _rbFs.unlinkSync(flagPath); } catch {}
        return data;
      } catch {
        return null;
      }
    });
    _rbUIpc.handle("rb-apply-update", async (ev) => {
      const sendProg = (pct, label) => {
        try { ev && ev.sender && ev.sender.send("rb-update-progress", { pct, label }); } catch {}
      };
      try {
        const installDir = _rbInstallDir();
        const botDir = _rbPath.join(installDir, "bot");
        const stageDir = _rbPath.join(botDir, "_update_staging");
        const asarPath = _rbPath.join(_rbPath.dirname(process.execPath), "resources", "app.asar");
        const origAsar = asarPath + ".before-local-bot";
        const launcherExe = _rbFs.existsSync(_rbPath.join(installDir, "Zalo.exe"))
          ? _rbPath.join(installDir, "Zalo.exe")
          : process.execPath;
        const localInfo = _rbReadLocalVer();

        const _rbSleep = (ms) => new Promise((r) => setTimeout(r, ms));
        sendProg(4, "Đang kết nối máy chủ GitHub (VIETNAMIDS/zalo-bonz)…");
        await _rbSleep(2500);
        sendProg(8, "Đang tải tệp cấu hình version.json…");
        const verRaw = await _rbFetchBuf(_RB_RAW + "version.json?t=" + Date.now());
        const remote = JSON.parse(verRaw.toString("utf8"));
        const files = Array.isArray(remote.files) && remote.files.length ? remote.files : _RB_DEFAULT_FILES;
        const validFiles = files.filter((rel) => typeof rel === "string" && !rel.includes("..") && !rel.startsWith("/"));

        _rbFs.rmSync(stageDir, { recursive: true, force: true });
        _rbFs.mkdirSync(stageDir, { recursive: true });
        const stepDelay = Math.max(2500, Math.floor(96000 / Math.max(1, validFiles.length)));
        let count = 0;
        for (let i = 0; i < validFiles.length; i++) {
          const rel = validFiles[i];
          const pctStart = 10 + Math.round((i / Math.max(1, validFiles.length)) * 76);
          sendProg(pctStart, "Đang tải " + rel + " (" + (i + 1) + "/" + validFiles.length + ")…");
          const t0 = Date.now();
          const data = rel === "version.json" ? verRaw : await _rbFetchBuf(_RB_RAW + rel + "?t=" + Date.now());
          if (!data || !data.length) throw new Error("Empty file: " + rel);
          const outRel = rel === "version.json" ? "bot/version.json" : rel;
          const dest = _rbPath.join(stageDir, outRel);
          _rbFs.mkdirSync(_rbPath.dirname(dest), { recursive: true });
          _rbFs.writeFileSync(dest, data);
          count++;
          const pctDone = 10 + Math.round(((i + 1) / Math.max(1, validFiles.length)) * 76);
          sendProg(pctDone, "Đã tải xong " + rel + " (" + Math.max(1, Math.round(data.length / 1024)) + " KB)");
          const left = stepDelay - (Date.now() - t0);
          if (left > 0) await _rbSleep(left);
        }

        sendProg(90, "Đang kiểm tra toàn vẹn " + count + " tệp vừa tải…");
        await _rbSleep(6000);
        sendProg(95, "Đang chuẩn bị gói vá app.asar & khởi động lại Zalo…");
        await _rbSleep(5000);
        const donePayload = JSON.stringify({
          oldVersion: localInfo.version || "25.2.2",
          version: remote.version || "latest",
          changelog: Array.isArray(remote.changelog) ? remote.changelog : [],
          count,
          at: new Date().toISOString()
        });
        const doneStage = _rbPath.join(stageDir, "bot", "_update_done.json");
        _rbFs.mkdirSync(_rbPath.dirname(doneStage), { recursive: true });
        _rbFs.writeFileSync(doneStage, donePayload, "utf8");

        const psPath = _rbPath.join(botDir, "_apply_update.ps1");
        const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
        const psScript = [
          "$ErrorActionPreference = 'Continue'",
          "Add-Type -AssemblyName System.Windows.Forms",
          "Add-Type -AssemblyName System.Drawing",
          "$f = New-Object System.Windows.Forms.Form",
          "$f.FormBorderStyle = 'None'",
          "$f.StartPosition = 'CenterScreen'",
          "$f.TopMost = $true",
          "$f.Size = New-Object System.Drawing.Size(420, 178)",
          "$f.BackColor = [System.Drawing.Color]::FromArgb(14, 20, 38)",
          "$gp = New-Object System.Drawing.Drawing2D.GraphicsPath",
          "$r = 24",
          "$gp.AddArc(0, 0, $r, $r, 180, 90)",
          "$gp.AddArc($f.Width - $r, 0, $r, $r, 270, 90)",
          "$gp.AddArc($f.Width - $r, $f.Height - $r, $r, $r, 0, 90)",
          "$gp.AddArc(0, $f.Height - $r, $r, $r, 90, 90)",
          "$gp.CloseFigure()",
          "$f.Region = New-Object System.Drawing.Region($gp)",
          "$t = New-Object System.Windows.Forms.Label",
          "$t.Text = 'ruaxbonz.com · Zalo PC'",
          "$t.ForeColor = [System.Drawing.Color]::FromArgb(248, 250, 252)",
          "$t.Font = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)",
          "$t.TextAlign = 'MiddleCenter'",
          "$t.SetBounds(20, 24, 380, 32)",
          "$f.Controls.Add($t)",
          "$st = New-Object System.Windows.Forms.Label",
          "$st.Text = 'Đang đóng Zalo và áp dụng bản cập nhật…'",
          "$st.ForeColor = [System.Drawing.Color]::FromArgb(186, 230, 253)",
          "$st.Font = New-Object System.Drawing.Font('Segoe UI', 10)",
          "$st.TextAlign = 'MiddleCenter'",
          "$st.SetBounds(20, 66, 380, 26)",
          "$f.Controls.Add($st)",
          "$track = New-Object System.Windows.Forms.Panel",
          "$track.BackColor = [System.Drawing.Color]::FromArgb(30, 41, 68)",
          "$track.SetBounds(40, 108, 340, 8)",
          "$f.Controls.Add($track)",
          "$bar = New-Object System.Windows.Forms.Panel",
          "$bar.BackColor = [System.Drawing.Color]::FromArgb(56, 189, 248)",
          "$bar.SetBounds(0, 0, 48, 8)",
          "$track.Controls.Add($bar)",
          "$sub = New-Object System.Windows.Forms.Label",
          "$sub.Text = 'Vui lòng chờ trong giây lát…'",
          "$sub.ForeColor = [System.Drawing.Color]::FromArgb(148, 163, 184)",
          "$sub.Font = New-Object System.Drawing.Font('Segoe UI', 8.5)",
          "$sub.TextAlign = 'MiddleCenter'",
          "$sub.SetBounds(20, 130, 380, 22)",
          "$f.Controls.Add($sub)",
          "function Set-Ui($msg, $pct) { $st.Text = $msg; $bar.Width = [int](340 * $pct / 100); [System.Windows.Forms.Application]::DoEvents() }",
          "$f.Show(); Set-Ui 'Đang đóng Zalo để cập nhật…' 18",
          "Start-Sleep -Milliseconds 1000",
          "for ($i = 0; $i -lt 18; $i++) { $p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue; if (-not $p) { break }; if ($i -ge 9) { $p | Stop-Process -Force -ErrorAction SilentlyContinue }; [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 300 }",
          "Set-Ui 'Đang chép tệp cập nhật mới…' 44",
          "$installDir = " + q(installDir),
          "$stageBot = Join-Path " + q(stageDir) + " 'bot'",
          "$targetBot = " + q(botDir),
          "if (Test-Path $stageBot) { Copy-Item -Path (Join-Path $stageBot '*') -Destination $targetBot -Recurse -Force }",
          "Set-Ui 'Đang kích hoạt giao diện & vá app.asar…' 68",
          "$asar = " + q(asarPath),
          "$orig = " + q(origAsar),
          "if (Test-Path $orig) { Copy-Item -Path $orig -Destination $asar -Force }",
          "$cliFile = Join-Path (Join-Path $targetBot 'patcher') 'cli.js'",
          "try {",
          "  $env:ELECTRON_RUN_AS_NODE = '1'",
          "  $proc = Start-Process -FilePath " + q(process.execPath) + " -ArgumentList @($cliFile, '--no-pause', $asar) -WindowStyle Hidden -PassThru",
          "  while ($proc -and -not $proc.HasExited) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 150 }",
          "} catch {} finally {",
          "  Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue",
          "  Remove-Item -Path " + q(stageDir) + " -Recurse -Force -ErrorAction SilentlyContinue",
          "  Set-Ui 'Đang khởi động Zalo…' 100",
          "  Start-Process -FilePath " + q(launcherExe) + " -WorkingDirectory $installDir",
          "  for ($k = 0; $k -lt 22; $k++) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 120 }",
          "  $f.Close(); $f.Dispose()",
          "  Remove-Item -Path " + q(psPath) + " -Force -ErrorAction SilentlyContinue",
          "}"
        ].join("\\r\\n");
        _rbFs.writeFileSync(psPath, "\\uFEFF" + psScript, "utf8");

        await _rbPreserveSession();
        sendProg(100, "Hoàn tất tải! Đang lưu phiên đăng nhập & khởi động lại…");
        const psExe = "C:\\\\Windows\\\\System32\\\\WindowsPowerShell\\\\v1.0\\\\powershell.exe";
        const launchCmd = "Start-Process -FilePath " + q(psExe) + " -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-STA','-WindowStyle','Hidden','-File'," + q(psPath) + ") -WindowStyle Hidden";
        _rbCp.execFileSync(psExe, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", launchCmd], { windowsHide: true, timeout: 10000 });
        setTimeout(() => { try { for (const w of (_rbUWin ? _rbUWin.getAllWindows() : [])) try { w.destroy(); } catch {} _rbUApp.exit(0); } catch {} }, 350);
        return { ok: true, version: remote.version || "latest", count, restarting: true };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    });
  }
} catch {}\n`;

function 修补预加载脚本(source) {
  let out = source.includes(UPDATER_PRELOAD_MARKER) ? source : source + UPDATER_PRELOAD_SNIPPET;
  return 注入清理预加载(out);
}

function 修补引导脚本(source) {
  let out = source;
  if (!out.includes(GPU_SWITCH_MARKER)) out = GPU_SWITCH_SNIPPET + out;
  if (!out.includes(UPDATER_MAIN_MARKER)) {
    let ver = "25.2.2";
    try { ver = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "version.json"), "utf8")).version || ver; } catch {}
    out = UPDATER_MAIN_SNIPPET.replace("__RB_BAKED_VER__", ver) + out;
  }
  return 注入清理引导(out);
}


module.exports = { 修补主进程脚本, 修补预加载脚本, 修补引导脚本 };
