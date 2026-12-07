const crypto = require("crypto");

const digest = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

function 读取条目(buffer, dataStart, entry) {
  const start = dataStart + Number(entry.offset);
  const content = buffer.subarray(start, start + entry.size);
  if (content.length !== entry.size) throw new Error("ASAR entry truncated");
  if (entry.integrity && typeof entry.integrity.hash === "string" && entry.integrity.hash !== digest(content)) {
    throw new Error("ASAR entry integrity mismatch");
  }
  return content;
}

function 读取归档(buffer) {
  if (buffer.length < 16 || buffer.readUInt32LE(0) !== 4) throw new Error("Not an ASAR archive");
  const headerSize = buffer.readUInt32LE(4);
  const jsonSize = buffer.readUInt32LE(12);
  const dataStart = 8 + headerSize;
  if (16 + jsonSize > dataStart || dataStart > buffer.length) throw new Error("ASAR header invalid");
  let tree;
  try {
    tree = JSON.parse(buffer.toString("utf8", 16, 16 + jsonSize));
  } catch {
    throw new Error("ASAR header JSON invalid");
  }
  const dist = tree.files && tree.files["pc-dist"];
  const entry = dist && dist.files && dist.files["index.html"];
  if (!entry) throw new Error("pc-dist/index.html not found");
  const html = 读取条目(buffer, dataStart, entry);
  const mainEntry = tree.files && tree.files["main-dist"] && tree.files["main-dist"].files && tree.files["main-dist"].files["main.js"];
  const mainJs = mainEntry ? 读取条目(buffer, dataStart, mainEntry) : null;
  const preloadEntry = tree.files && tree.files["main-dist"] && tree.files["main-dist"].files && tree.files["main-dist"].files["preload-render.js"];
  const preloadJs = preloadEntry ? 读取条目(buffer, dataStart, preloadEntry) : null;
  const bootEntry = tree.files && tree.files["bootstrap.js"];
  const bootJs = bootEntry ? 读取条目(buffer, dataStart, bootEntry) : null;
  const favEntry = dist && dist.files && dist.files["favicon.ico"];
  const favIco = favEntry ? 读取条目(buffer, dataStart, favEntry) : null;
  const loginEntry = dist && dist.files && dist.files["login.html"];
  const loginHtml = loginEntry ? 读取条目(buffer, dataStart, loginEntry) : null;
  const compactEntry = dist && dist.files && dist.files["compact-app.html"];
  const compactHtml = compactEntry ? 读取条目(buffer, dataStart, compactEntry) : null;
  return { tree, entry, html, mainEntry, mainJs, preloadEntry, preloadJs, bootEntry, bootJs, favEntry, favIco, loginEntry, loginHtml, compactEntry, compactHtml, dataStart };
}

function 构建归档头(tree) {
  const json = Buffer.from(JSON.stringify(tree));
  const padded = Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(16 + padded);
  header.writeUInt32LE(4, 0);
  header.writeUInt32LE(8 + padded, 4);
  header.writeUInt32LE(4 + padded, 8);
  header.writeUInt32LE(json.length, 12);
  json.copy(header, 16);
  return header;
}


function 更新校验信息(entry, offset, data) {
  entry.offset = String(offset);
  entry.size = data.length;
  if (entry.integrity && typeof entry.integrity === "object") {
    const blockSize = entry.integrity.blockSize || 4 * 1024 * 1024;
    entry.integrity.hash = digest(data);
    entry.integrity.blockSize = blockSize;
    entry.integrity.blocks = [];
    for (let i = 0; i < data.length; i += blockSize) {
      entry.integrity.blocks.push(digest(data.subarray(i, i + blockSize)));
    }
  }
}

function 重建归档(original, parsed, replacements) {
  const { tree, dataStart } = parsed;
  const chunks = [original.subarray(dataStart)];
  let cursor = original.length - dataStart;
  for (const { entry, data } of replacements) {
    更新校验信息(entry, cursor, data);
    chunks.push(data);
    cursor += data.length;
  }
  return Buffer.concat([构建归档头(tree), ...chunks]);
}


module.exports = { digest, 读取条目, 读取归档, 构建归档头, 更新校验信息, 重建归档 };
