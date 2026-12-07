(() => {
  if (typeof window === "undefined") return;
  const HLP_CSS_ID = "rb-help-card-css";
  const CONTACTS = [
    { kind: "zalo", label: "Inbox Zalo", sub: "Nhắn trực tiếp Zalo cho Admin ruaxbonz", value: "Inbox Zalo trực tiếp cho Admin ruaxbonz", badge: "Zalo", cls: "is-zalo" },
    { kind: "link", label: "Telegram", sub: "@Nhicutexinkgai", value: "@Nhicutexinkgai", url: "https://t.me/Nhicutexinkgai", badge: "TG", cls: "is-tg" },
    { kind: "link", label: "Website chính", sub: "ruaxbonz.com", value: "https://ruaxbonz.com", url: "https://ruaxbonz.com", badge: "WEB", cls: "is-web" },
    { kind: "link", label: "Dịch vụ MXH", sub: "subre3s.com", value: "https://subre3s.com", url: "https://subre3s.com", badge: "SUB", cls: "is-sub" },
    { kind: "link", label: "Giao dịch an toàn", sub: "gdvantoan.com", value: "https://gdvantoan.com", url: "https://gdvantoan.com", badge: "GD", cls: "is-gd" },
  ];
  function ensureCss() {
    if (document.getElementById(HLP_CSS_ID)) return;
    const s = document.createElement("style");
    s.id = HLP_CSS_ID;
    s.textContent = `
      @keyframes rbHlpSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      .rb-hlp-head{display:flex;align-items:center;gap:11px;margin-bottom:10px}
      .rb-hlp-orb{width:38px;height:38px;border-radius:50%;padding:2px;flex:none;background:linear-gradient(135deg,#a78bfa,#38bdf8);box-shadow:0 0 0 4px rgba(56,189,248,.16);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#fff;overflow:hidden}
      .rb-hlp-orb img{width:100%;height:100%;border-radius:50%;object-fit:cover;animation:rbHlpSpin 10s linear infinite}
      .rb-hlp-sub{font-size:12px;color:rgba(226,232,240,.72);margin-top:1px}
      .rb-hlp-badge{margin-left:auto;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;color:#fca5a5;background:rgba(239,68,68,.16);border:1px solid rgba(248,113,113,.38);white-space:nowrap}
      .rb-hlp-desc{font-size:12.5px;line-height:1.5;color:rgba(226,232,240,.88);margin-bottom:11px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
      .rb-hlp-list{display:flex;flex-direction:column;gap:8px;margin-bottom:8px}
      .rb-hlp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:13px;background:linear-gradient(135deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12);transition:border-color .16s,transform .16s}
      .rb-hlp-row:hover{border-color:rgba(56,189,248,.46);transform:translateY(-1px)}
      .rb-hlp-left{display:flex;align-items:center;gap:10px;min-width:0}
      .rb-hlp-ico{width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;letter-spacing:.3px;flex:none;color:#fff;border:1px solid rgba(255,255,255,.22)}
      .rb-hlp-ico.is-zalo{background:linear-gradient(135deg,#0068ff,#38bdf8)}
      .rb-hlp-ico.is-tg{background:linear-gradient(135deg,#0284c7,#22d3ee)}
      .rb-hlp-ico.is-web{background:linear-gradient(135deg,#2563eb,#6366f1)}
      .rb-hlp-ico.is-sub{background:linear-gradient(135deg,#7c3aed,#ec4899)}
      .rb-hlp-ico.is-gd{background:linear-gradient(135deg,#059669,#10b981)}
      .rb-hlp-meta{min-width:0}
      .rb-hlp-lbl{font-size:12.5px;font-weight:700;color:#f8fafc;line-height:1.25}
      .rb-hlp-val{font-size:12px;color:#7dd3fc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .rb-hlp-acts{display:flex;align-items:center;gap:6px;flex:none}
      .rb-hlp-btn{padding:5px 10px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#f1f5f9;transition:all .15s}
      .rb-hlp-btn:hover{background:rgba(56,189,248,.22);border-color:rgba(56,189,248,.52)}
      .rb-hlp-btn.is-primary{background:linear-gradient(135deg,rgba(14,165,233,.38),rgba(59,130,246,.32));border-color:rgba(56,189,248,.55);color:#e0f2fe}
      .rb-hlp-stat{min-height:18px;font-size:11.5px;font-weight:600;color:#86efac;margin-bottom:4px}
    `;
    document.head.appendChild(s);
  }
  function openExternalUrl(url) {
    try {
      const electron = window.require && window.require("electron");
      if (electron && electron.shell && typeof electron.shell.openExternal === "function") {
        electron.shell.openExternal(url);
        return true;
      }
    } catch {}
    try { window.open(url, "_blank", "noopener,noreferrer"); return true; } catch { return false; }
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch { return false; }
  }
  window.__rbShowHelpCard = function ({ addMessage, entries, onBack }) {
    ensureCss();
    const b = addMessage("");
    if (!b) return;
    const card = document.createElement("div");
    card.className = "rb-cln-card";
    b.replaceChildren(card);
    const av = window.__rbAvatar ? `<img src="${window.__rbAvatar}" alt="ruaxbonz">` : "RB";
    card.innerHTML = `<div class="rb-hlp-head"><div class="rb-hlp-orb">${av}</div><div><div class="rb-upd-title">Hỗ trợ &amp; Báo lỗi nghiêm trọng</div><div class="rb-hlp-sub">Kênh hỗ trợ chính thức · Admin ruaxbonz</div></div><span class="rb-hlp-badge">Hỗ trợ khẩn</span></div><div class="rb-hlp-desc">Nếu gặp <b>lỗi nghiêm trọng</b> (treo app, lỗi bản vá, mất kết nối hoặc sự cố tài khoản), hãy liên hệ các kênh dưới đây để được hỗ trợ khắc phục:</div><div class="rb-hlp-list"></div><div class="rb-hlp-stat" data-stat></div><div class="rb-back-row"><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>`;
    const list = card.querySelector(".rb-hlp-list");
    const stat = card.querySelector("[data-stat]");
    const setStat = (msg) => {
      stat.textContent = msg;
      clearTimeout(stat._t);
      stat._t = setTimeout(() => { stat.textContent = ""; }, 2800);
    };
    for (const item of CONTACTS) {
      const row = document.createElement("div");
      row.className = "rb-hlp-row";
      row.innerHTML = `<div class="rb-hlp-left"><div class="rb-hlp-ico ${item.cls}">${item.badge}</div><div class="rb-hlp-meta"><div class="rb-hlp-lbl">${item.label}</div><div class="rb-hlp-val">${item.sub}</div></div></div><div class="rb-hlp-acts"></div>`;
      const acts = row.querySelector(".rb-hlp-acts");
      if (item.url) {
        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "rb-hlp-btn is-primary";
        openBtn.textContent = "Mở";
        openBtn.onclick = () => {
          openExternalUrl(item.url);
          setStat("Đã mở " + item.sub);
        };
        acts.appendChild(openBtn);
      }
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "rb-hlp-btn";
      copyBtn.textContent = item.kind === "zalo" ? "Hướng dẫn" : "Copy";
      copyBtn.onclick = async () => {
        if (item.kind === "zalo") {
          setStat("Hãy inbox trực tiếp Zalo của Admin ruaxbonz kèm ảnh chụp lỗi.");
          return;
        }
        const ok = await copyText(item.value);
        setStat(ok ? "Đã sao chép: " + item.value : "Liên hệ: " + item.value);
      };
      acts.appendChild(copyBtn);
      list.appendChild(row);
    }
    const backBtn = card.querySelector("[data-back]");
    if (backBtn) backBtn.onclick = () => { if (typeof onBack === "function") onBack(); };
    if (entries) entries.scrollTop = entries.scrollHeight;
  };
})();
