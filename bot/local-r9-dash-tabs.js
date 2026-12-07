(() => {
  if (typeof window === "undefined") return;

  const P_META = {
    openrouter: { tag: "OR", bg: "linear-gradient(135deg,#6366f1,#3b82f6)", desc: "Hỗ trợ Login OAuth 1 chạm & nhiều model :free" },
    gemini: { tag: "GM", bg: "linear-gradient(135deg,#2563eb,#38bdf8)", desc: "Google AI Studio · Gemini 2.5 Flash / Pro" },
    groq: { tag: "GQ", bg: "linear-gradient(135deg,#ea580c,#f59e0b)", desc: "Siêu tốc Llama 3.3 / Qwen miễn phí giới hạn" },
    deepseek: { tag: "DS", bg: "linear-gradient(135deg,#0284c7,#22d3ee)", desc: "DeepSeek Chat & Reasoner giá rẻ" },
    openai: { tag: "OA", bg: "linear-gradient(135deg,#059669,#10b981)", desc: "GPT-4o / GPT-4o-mini / o4-mini chính chủ" },
    anthropic: { tag: "AN", bg: "linear-gradient(135deg,#b45309,#f97316)", desc: "Claude Sonnet / Haiku chuẩn Anthropic API" },
    custom: { tag: "CU", bg: "linear-gradient(135deg,#64748b,#475569)", desc: "Endpoint OpenAI-compatible tự host / Ollama" }
  };

  async function cp(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  function renderProvidersTab(ctx) {
    const { body, api, cur, setCur, setStat, draw, addingProv, setAddingProv } = ctx;
    const accs = cur.accounts || [];
    const activeCount = accs.filter((a) => a.enabled).length;
    const st = cur.stats || { totalReq: 0, okReq: 0, errReq: 0 };
    const providers = cur.providers || [];

    const gridHtml = providers.map((p) => {
      const m = P_META[p.id] || P_META.custom;
      const cnt = accs.filter((a) => a.provider === p.id).length;
      const hasOAuth = Array.isArray(p.authModes) && p.authModes.includes("oauth");
      return (
        '<div class="rb-r9d-pcard">' +
          '<div class="rb-r9-row">' +
            '<div style="display:flex;align-items:center;gap:9px">' +
              '<div class="rb-r9d-pico" style="background:' + m.bg + '">' + m.tag + '</div>' +
              '<div><div class="rb-r9-lbl">' + p.name + '</div><div class="rb-r9-muted">' + cnt + ' tài khoản</div></div>' +
            '</div>' +
            '<span class="rb-r9-pill ' + (cnt ? "is-on" : "") + '">' + (hasOAuth ? "OAuth" : "API Key") + '</span>' +
          '</div>' +
          '<div class="rb-r9-muted">' + m.desc + '</div>' +
          '<div style="display:flex;gap:6px;margin-top:auto">' +
            (hasOAuth ? '<button type="button" class="rb-r9-btn is-primary" style="flex:1" data-oauth="' + p.id + '">' + (cur.oauthPending ? "Đang chờ..." : "Login OAuth") + '</button>' : '') +
            '<button type="button" class="rb-r9-btn" style="flex:1" data-addp="' + p.id + '">+ Thêm Key</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    let addFormHtml = "";
    if (addingProv) {
      const pObj = providers.find((x) => x.id === addingProv) || { id: addingProv, name: addingProv, baseUrl: "" };
      addFormHtml =
        '<div class="rb-r9-box rb-r9-col" style="border-color:rgba(56,189,248,0.4)">' +
          '<div class="rb-r9-row"><div class="rb-r9-lbl">Thêm API Key · ' + pObj.name + '</div><button type="button" class="rb-r9-btn" data-cancel-add>Đóng</button></div>' +
          '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px">' +
            '<input class="rb-r9-inp" data-lbl placeholder="Tên gợi nhớ (VD: Key 1)">' +
            '<input class="rb-r9-inp" type="password" data-key placeholder="Dán API Key vào đây...">' +
          '</div>' +
          (addingProv === "custom" ? '<input class="rb-r9-inp" data-base placeholder="Base URL (VD: http://127.0.0.1:11434/v1)">' : '') +
          '<div class="rb-r9-row">' +
            '<input class="rb-r9-inp" data-mods placeholder="Model tuỳ chỉnh (cách nhau dấu phẩy, có thể bỏ trống)" style="flex:1">' +
            '<button type="button" class="rb-r9-btn is-primary" data-save-acc>Lưu tài khoản</button>' +
          '</div>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="rb-r9d-stats">' +
        '<div class="rb-r9d-statbox"><div class="rb-r9-muted">Tài khoản</div><strong>' + accs.length + '</strong></div>' +
        '<div class="rb-r9d-statbox"><div class="rb-r9-muted">Đang bật</div><strong>' + activeCount + '</strong></div>' +
        '<div class="rb-r9d-statbox"><div class="rb-r9-muted">Tổng Request</div><strong>' + st.totalReq + '</strong></div>' +
        '<div class="rb-r9d-statbox"><div class="rb-r9-muted">Thành công</div><strong>' + st.okReq + '</strong></div>' +
      '</div>' +
      addFormHtml +
      '<div class="rb-r9d-pgrid">' + gridHtml + '</div>' +
      '<div class="rb-r9-lbl" style="margin-bottom:7px">Danh sách tài khoản đã kết nối (' + accs.length + ')</div>' +
      '<div data-acclist></div>';

    for (const b of body.querySelectorAll("[data-oauth]")) {
      b.onclick = async () => {
        b.disabled = true;
        setStat("Đang mở trình duyệt đăng nhập OpenRouter OAuth PKCE...");
        const r = await api.startOAuth({ label: "OpenRouter OAuth" }).catch((e) => ({ ok: false, error: String(e) }));
        if (!r || !r.ok) { b.disabled = false; setStat("Lỗi OAuth: " + (r && r.error ? r.error : "")); }
      };
    }
    for (const b of body.querySelectorAll("[data-addp]")) {
      b.onclick = () => { setAddingProv(b.getAttribute("data-addp")); draw(); };
    }
    if (addingProv) {
      body.querySelector("[data-cancel-add]").onclick = () => { setAddingProv(""); draw(); };
      body.querySelector("[data-save-acc]").onclick = async () => {
        const secret = body.querySelector("[data-key]").value.trim();
        if (!secret) return setStat("Hãy dán API Key trước.");
        const modelsRaw = body.querySelector("[data-mods]").value.trim();
        const models = modelsRaw ? modelsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
        const baseEl = body.querySelector("[data-base]");
        const res = await api.saveAccount({
          provider: addingProv,
          label: body.querySelector("[data-lbl]").value.trim() || (addingProv.toUpperCase() + " Key"),
          authType: "apikey",
          secret,
          baseUrl: baseEl ? baseEl.value.trim() : "",
          models
        }).catch((e) => ({ ok: false, error: String(e) }));
        if (res && res.ok) { setAddingProv(""); setCur(res); draw(); setStat("Đã thêm tài khoản thành công."); }
        else setStat("Lỗi lưu: " + (res && res.error ? res.error : ""));
      };
    }

    const list = body.querySelector("[data-acclist]");
    if (!accs.length) {
      list.innerHTML = '<div class="rb-r9-box"><div class="rb-r9-muted">Chưa có tài khoản nào. Bấm Login OAuth trên OpenRouter hoặc + Thêm Key ở thẻ provider phía trên.</div></div>';
      return;
    }
    for (const a of accs) {
      const row = document.createElement("div");
      row.className = "rb-r9-acc";
      const isCd = a.cooldownUntil && a.cooldownUntil > Date.now();
      row.innerHTML =
        '<div class="rb-r9-row">' +
          '<div>' +
            '<div class="rb-r9-lbl">' + a.label + ' <span class="rb-r9-pill">' + a.provider + ' · ' + a.authType + '</span></div>' +
            '<div class="rb-r9-muted">' + a.secretMasked + ' · OK ' + a.hits + ' · Lỗi ' + a.errors + (isCd ? ' · Cooldown' : '') + (a.lastError ? (' · ' + a.lastError) : '') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex:none">' +
            '<button type="button" class="rb-r9-btn" data-t>Test</button>' +
            '<button type="button" class="rb-r9-btn" data-tog>' + (a.enabled ? "Tắt" : "Bật") + '</button>' +
            '<button type="button" class="rb-r9-btn is-danger" data-del>Xoá</button>' +
          '</div>' +
        '</div>';
      row.querySelector("[data-t]").onclick = async (ev) => {
        ev.target.disabled = true;
        setStat("Đang test kết nối " + a.label + "...");
        const r = await api.testAccount(a.id).catch((e) => ({ ok: false, error: String(e) }));
        setStat(r && r.ok ? ("Kết nối OK (" + r.model + ")") : ("Test lỗi: " + (r && r.error ? r.error : "")));
        const next = await api.status();
        if (next && next.ok) setCur(next);
        ev.target.disabled = false;
      };
      row.querySelector("[data-tog]").onclick = async () => {
        const r = await api.saveAccount({ id: a.id, enabled: !a.enabled });
        if (r && r.ok) { setCur(r); draw(); }
      };
      row.querySelector("[data-del]").onclick = async () => {
        const r = await api.removeAccount(a.id);
        if (r && r.ok) { setCur(r); draw(); }
      };
      list.appendChild(row);
    }
  }

  function renderCombosTab({ body, api, cur, setCur, setStat, draw }) {
    const combos = cur.combos || [];
    body.innerHTML =
      '<div class="rb-r9-box rb-r9-col">' +
        '<div class="rb-r9-lbl">Tạo Combo Auto-Fallback mới</div>' +
        '<div class="rb-r9-muted">Nhập chuỗi <code>provider/model</code> ngăn cách bằng dấu phẩy. Khi model đầu lỗi/429 sẽ tự chuyển sang model kế tiếp.</div>' +
        '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px">' +
          '<input class="rb-r9-inp" data-cname placeholder="Tên combo (VD: my-free)">' +
          '<input class="rb-r9-inp" data-ctgt placeholder="openrouter/deepseek/deepseek-r1:free, gemini/gemini-2.5-flash">' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end"><button type="button" class="rb-r9-btn is-primary" data-csave>Lưu Combo</button></div>' +
      '</div>' +
      combos.map((c) =>
        '<div class="rb-r9-acc">' +
          '<div class="rb-r9-row">' +
            '<div><div class="rb-r9-lbl">combo:' + c.name + '</div><div class="rb-r9-muted">' + c.targets.map((t) => t.provider + '/' + t.model).join(' → ') + '</div></div>' +
            '<button type="button" class="rb-r9-btn is-danger" data-cdel="' + c.id + '">Xoá</button>' +
          '</div>' +
        '</div>'
      ).join("");

    body.querySelector("[data-csave]").onclick = async () => {
      const name = body.querySelector("[data-cname]").value.trim();
      const raw = body.querySelector("[data-ctgt]").value.trim();
      const targets = raw.split(",").map((s) => s.trim()).filter(Boolean).map((item) => {
        const idx = item.indexOf("/");
        return idx > 0 ? { provider: item.slice(0, idx).toLowerCase(), model: item.slice(idx + 1) } : null;
      }).filter(Boolean);
      if (!name || !targets.length) return setStat("Hãy nhập tên combo và ít nhất 1 target hợp lệ (provider/model).");
      const r = await api.saveCombo({ name, label: name, targets }).catch((e) => ({ ok: false, error: String(e) }));
      if (r && r.ok) { setCur(r); draw(); setStat("Đã lưu combo:" + name); }
      else setStat("Lỗi: " + (r && r.error ? r.error : ""));
    };
    for (const b of body.querySelectorAll("[data-cdel]")) {
      b.onclick = async () => {
        const r = await api.removeCombo(b.getAttribute("data-cdel"));
        if (r && r.ok) { setCur(r); draw(); }
      };
    }
  }

  function renderApiLogsTab({ body, api, cur, setCur, setStat, draw }) {
    const logs = cur.logs || [];
    const logsHtml = logs.length
      ? logs.map((l) => {
          const t = new Date(l.ts || Date.now()).toLocaleTimeString("vi-VN");
          const ok = Number(l.status) < 400;
          return '<div class="rb-r9-acc"><div class="rb-r9-row">' +
            '<div class="rb-r9-muted"><b>' + t + '</b> · <code>' + l.model + '</code> · ' + (l.account || "") + '</div>' +
            '<span class="rb-r9-pill ' + (ok ? "is-on" : "is-warn") + '">' + l.status + ' · ' + (l.ms || 0) + 'ms</span>' +
          '</div>' + (l.error ? '<div class="rb-r9-muted" style="color:#fca5a5">' + l.error + '</div>' : '') + '</div>';
        }).join("")
      : '<div class="rb-r9-muted">Chưa có request nào được ghi nhận.</div>';

    body.innerHTML =
      '<div class="rb-r9-box rb-r9-col">' +
        '<div class="rb-r9-row"><div><div class="rb-r9-lbl">Local API Key</div><div class="rb-r9-muted"><code>' + cur.localApiKey + '</code></div></div>' +
        '<div style="display:flex;gap:6px"><button type="button" class="rb-r9-btn" data-cpk>Copy Key</button><button type="button" class="rb-r9-btn" data-reg>Đổi Key</button></div></div>' +
        '<div class="rb-r9-row">' +
          '<div style="display:flex;gap:7px;align-items:center"><span class="rb-r9-lbl">Cổng Proxy</span><input class="rb-r9-inp" data-port style="width:90px" value="' + cur.port + '"><button type="button" class="rb-r9-btn" data-sport>Lưu cổng</button></div>' +
          '<div style="display:flex;gap:6px"><button type="button" class="rb-r9-btn" data-auto>' + (cur.autoStart ? "Auto-start: Bật" : "Auto-start: Tắt") + '</button><button type="button" class="rb-r9-btn" data-auth>' + (cur.requireAuth ? "Khoá Key: Bật" : "Khoá Key: Tắt") + '</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="rb-r9-row" style="margin-bottom:7px"><div class="rb-r9-lbl">Nhật ký Request gần nhất (' + logs.length + ')</div><button type="button" class="rb-r9-btn" data-clogs>Xoá nhật ký</button></div>' +
      logsHtml;

    body.querySelector("[data-cpk]").onclick = async () => { await cp(cur.localApiKey); setStat("Đã sao chép Local API Key."); };
    body.querySelector("[data-reg]").onclick = async () => { const r = await api.regenKey(); if (r && r.ok) { setCur(r); draw(); } };
    body.querySelector("[data-sport]").onclick = async () => {
      const p = Number(body.querySelector("[data-port]").value);
      const r = await api.setSettings({ port: p }).catch((e) => ({ ok: false, error: String(e) }));
      if (r && r.ok) { setCur(r); draw(); setStat("Đã cập nhật cổng :" + r.port); }
      else setStat(r && r.error ? r.error : "Cổng không hợp lệ (1024-65535)");
    };
    body.querySelector("[data-auto]").onclick = async () => { const r = await api.setAutoStart(!cur.autoStart); if (r && r.ok) { setCur(r); draw(); } };
    body.querySelector("[data-auth]").onclick = async () => { const r = await api.setSettings({ requireAuth: !cur.requireAuth }); if (r && r.ok) { setCur(r); draw(); } };
    body.querySelector("[data-clogs]").onclick = async () => { const r = await api.clearLogs(); if (r && r.ok) { setCur(r); draw(); } };
  }

  window.__rbR9DashTabs = { renderProvidersTab, renderCombosTab, renderApiLogsTab };
})();
