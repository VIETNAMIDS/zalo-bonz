const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { 读取归档 } = require("./asar");

const BACKUP_SUFFIX = ".before-local-bot";
const STYLE_ID = "rb-local-chat-style";
const MARKER = '<script id="rb-local-chat">';
const GPU_SWITCH_MARKER = "/* rb-turbo-gpu */";

function 格式化字节(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "N/A";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return value.toFixed(i >= 2 ? 2 : 0) + " " + units[i];
}

function 格式化运行时间(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return (d ? d + "d " : "") + h + "h " + m + "m";
}

function 执行系统命令(script, timeout = 3000) {
  if (process.platform !== "win32") return "";
  try {
    return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      timeout,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function 采集电脑信息(archivePath) {
  const cpus = os.cpus() || [];
  const totalRam = os.totalmem();
  const freeRam = os.freemem();
  const usedRam = totalRam - freeRam;
  let user = "unknown";
  try { user = os.userInfo().username; } catch {}

  let gpu = [];
  if (process.platform === "win32") {
    const rawGpu = 执行系统命令("(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join '|'");
    if (rawGpu) gpu = rawGpu.split("|").map((s) => s.trim()).filter(Boolean);
  }

  let disk = null;
  if (archivePath && typeof fs.statfsSync === "function") {
    try {
      const stat = fs.statfsSync(path.dirname(archivePath));
      const total = Number(stat.blocks) * Number(stat.bsize);
      const free = Number(stat.bavail) * Number(stat.bsize);
      disk = {
        drive: path.parse(archivePath).root,
        totalBytes: total,
        freeBytes: free,
        total: 格式化字节(total),
        free: 格式化字节(free),
      };
    } catch {}
  }

  return {
    hostname: os.hostname(),
    user,
    os: (typeof os.version === "function" ? os.version() : os.type()) + " (" + os.release() + ")",
    platform: process.platform,
    arch: os.arch(),
    uptime: 格式化运行时间(os.uptime()),
    cpu: {
      model: cpus[0] ? cpus[0].model.trim() : "Unknown",
      threads: cpus.length,
      speedMhz: cpus[0] ? cpus[0].speed : 0,
    },
    memory: {
      totalBytes: totalRam,
      usedBytes: usedRam,
      freeBytes: freeRam,
      total: 格式化字节(totalRam),
      used: 格式化字节(usedRam),
      free: 格式化字节(freeRam),
      usedPercent: totalRam ? Math.round((usedRam / totalRam) * 100) : 0,
    },
    gpu: gpu.length ? gpu : ["Không xác định"],
    disk,
    nodeVersion: process.version,
  };
}

function 采集应用信息(archivePath) {
  const stat = fs.statSync(archivePath);
  const original = fs.readFileSync(archivePath);
  const parsed = 读取归档(original);

  let pkg = null;
  try {
    const pkgEntry = parsed.tree.files && parsed.tree.files["package.json"];
    if (pkgEntry) {
      pkg = JSON.parse(读取条目(original, parsed.dataStart, pkgEntry).toString("utf8"));
    }
  } catch {}

  const html = parsed.html.toString("utf8");
  const mainJs = parsed.mainJs ? parsed.mainJs.toString("utf8") : "";
  const bootJs = parsed.bootJs ? parsed.bootJs.toString("utf8") : "";

  const backupPath = archivePath + BACKUP_SUFFIX;
  const hasBackup = fs.existsSync(backupPath);
  const backupSize = hasBackup ? fs.statSync(backupPath).size : 0;

  let running = { count: 0, ramMB: 0 };
  if (process.platform === "win32") {
    const rawProc = 执行系统命令("$p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue; if ($p) { $sum = ($p | Measure-Object WorkingSet64 -Sum).Sum; \"$($p.Count)|$([math]::Round($sum/1MB,1))\" } else { '0|0' }", 2500);
    const parts = rawProc.split("|");
    if (parts.length === 2) {
      running = { count: Number(parts[0]) || 0, ramMB: Number(parts[1]) || 0 };
    }
  }

  return {
    archivePath,
    installDir: path.dirname(path.dirname(archivePath)),
    appName: pkg?.name || "Zalo",
    version: pkg?.version || "Không rõ",
    description: pkg?.description || "",
    archiveSizeBytes: stat.size,
    archiveSize: 格式化字节(stat.size),
    lastModified: stat.mtime.toISOString(),
    patches: {
      ruaxbonzMod: html.includes("ruaxbonz-theme-script") || html.includes("u459-script"),
      localBotTurbo: html.includes(MARKER),
      mainWindowOpaque: mainJs.includes("transparent:!1,thickFrame:!0"),
      gpuStartupFlags: bootJs.includes(GPU_SWITCH_MARKER),
    },
    backup: {
      exists: hasBackup,
      path: backupPath,
      size: hasBackup ? 格式化字节(backupSize) : null,
    },
    running,
  };
}

function printInfo(sys, zalo, detailed = true) {
  console.log("--- THÔNG TIN MÁY ---");
  console.log("  Máy / User : " + sys.hostname + " / " + sys.user);
  console.log("  Hệ điều hành: " + sys.os + " [" + sys.arch + "]");
  console.log("  CPU        : " + sys.cpu.model + " (" + sys.cpu.threads + " luồng)");
  console.log("  RAM        : " + sys.memory.used + " / " + sys.memory.total + " (" + sys.memory.usedPercent + "%, trống " + sys.memory.free + ")");
  console.log("  GPU        : " + sys.gpu.join(" + "));
  if (detailed) {
    if (sys.disk) console.log("  Ổ đĩa Zalo : " + sys.disk.drive + " trống " + sys.disk.free + " / " + sys.disk.total);
    console.log("  Uptime     : " + sys.uptime);
  }
  if (zalo) {
    console.log("--- THÔNG TIN ZALO PC ---");
    console.log("  Ứng dụng   : " + zalo.appName + " v" + zalo.version + (zalo.description ? " (" + zalo.description + ")" : ""));
    console.log("  Đường dẫn  : " + zalo.archivePath);
    console.log("  Dung lượng : " + zalo.archiveSize + " (cập nhật: " + new Date(zalo.lastModified).toLocaleString() + ")");
    console.log("  Đang chạy  : " + (zalo.running.count > 0 ? ("Có (" + zalo.running.count + " tiến trình, " + zalo.running.ramMB + " MB RAM)") : "Không"));
    if (detailed) {
      const flag = (v) => (v ? "Đã bật" : "Chưa");
      console.log("  Mod nền    : " + (zalo.patches.ruaxbonzMod ? "ruaxbonz" : "Zalo gốc"));
      console.log("  Bot + Turbo: " + flag(zalo.patches.localBotTurbo));
      console.log("  Tối ưu DWM : " + flag(zalo.patches.mainWindowOpaque));
      console.log("  Cờ GPU     : " + flag(zalo.patches.gpuStartupFlags));
      console.log("  Backup gốc : " + (zalo.backup.exists ? ("Có (" + zalo.backup.size + ")") : "Chưa tạo"));
    }
  }
  console.log("--------------------------------------------");
}


module.exports = { 格式化字节, 格式化运行时间, 执行系统命令, 采集电脑信息, 采集应用信息, printInfo };
