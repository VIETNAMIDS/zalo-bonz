(() => {
  if (typeof window === "undefined") return;

  const GROUPS = [
    { id: "all", label: "Tất cả (100)" },
    { id: "free", label: "Miễn phí" },
    { id: "openai", label: "OpenAI" },
    { id: "claude", label: "Claude" },
    { id: "gemini", label: "Gemini" },
    { id: "deepseek", label: "DeepSeek" },
    { id: "grok", label: "Grok" },
    { id: "qwen", label: "Qwen" },
    { id: "llama", label: "Llama" },
    { id: "other", label: "Khác" }
  ];

  async function cp(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  function renderModelsTab(ctx) {
    const { body, api, cur, setCur, setStat, draw, filter, setFilter, query, setQuery, onPickKey, onOpenAi } = ctx;
    const models = cur.models || [];
    const q = (query || "").trim().toLowerCase();
    const shown = models.filter((m) => {
      if (filter !== "all" && m.group !== filter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || m.provider.toLowerCase().includes(q) || (m.tag || "").toLowerCase().includes(q);
    });

    const filtersHtml = GROUPS.map((g) =>
      '<button type="button" class="rb-r9d-fbtn ' + (filter === g.id ? "is-active" : "") + '" data-grp="' + g.id + '">' + g.label + '</button>'
    ).join("");

    const cardsHtml = shown.map((m) => {
      const ico = window.__rbModelIcon ? window.__rbModelIcon(m, 30) : "";
      return (
        '<div class="rb-r9d-mcard">' +
          '<div class="rb-r9-row">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0">' +
              ico +
              '<div style="min-width:0">' +
                '<div class="rb-r9-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + m.name + '</div>' +
                '<div class="rb-r9d-mtag">' + (m.tag || m.provider) + '</div>' +
              '</div>' +
            '</div>' +
            '<span class="rb-r9-pill ' + (m.ready ? "is-on" : "is-warn") + '">' + (m.ready ? "Sẵn sàng" : "Thiếu Key") + '</span>' +
          '</div>' +
          '<div class="rb-r9-muted" style="font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><code>' + m.id + '</code></div>' +
          '<div class="rb-r9-row" style="margin-top:auto">' +
            '<button type="button" class="rb-r9-btn ' + (m.ready ? "is-primary" : "") + '" style="flex:1" data-use="' + m.id + '" data-prov="' + m.provider + '" data-rdy="' + (m.ready ? "1" : "0") + '">' + (m.ready ? "Chat ngay" : "Gắn Key " + m.provider) + '</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    body.innerHTML =
      '<div class="rb-r9-row" style="margin-bottom:9px;gap:8px">' +
        '<input class="rb-r9-inp" data-q value="' + (query || "").replace(/"/g, "&quot;") + '" placeholder="Tìm nhanh trong ' + models.length + ' model (VD: gpt-4o, claude, gemini, deepseek, free...)" style="flex:1">' +
        '<span class="rb-r9-pill">' + shown.length + ' / ' + models.length + ' model</span>' +
      '</div>' +
      '<div class="rb-r9d-filters">' + filtersHtml + '</div>' +
      '<div class="rb-r9d-mgrid">' + (cardsHtml || '<div class="rb-r9-muted">Không tìm thấy model phù hợp.</div>') + '</div>';

    const inp = body.querySelector("[data-q]");
    inp.oninput = () => {
      setQuery(inp.value);
      draw();
      const nextInp = body.querySelector("[data-q]");
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    for (const fb of body.querySelectorAll("[data-grp]")) {
      fb.onclick = () => { setFilter(fb.getAttribute("data-grp")); draw(); };
    }
    for (const ub of body.querySelectorAll("[data-use]")) {
      ub.onclick = async () => {
        const modId = ub.getAttribute("data-use");
        const prov = ub.getAttribute("data-prov");
        const rdy = ub.getAttribute("data-rdy") === "1";
        if (!rdy) { onPickKey(prov); return; }
        const r = await api.setSettings({ activeModel: modId });
        if (r && r.ok) setCur(r);
        setStat("Đã chọn model " + modId);
        if (onOpenAi) onOpenAi();
      };
    }
  }

  function renderApiKeysTab(ctx) {
    const { body, api, cur, setCur, setStat, draw, selectedProv, setSelectedProv } = ctx;
    const providers = cur.providers || [];
    const accs = cur.accounts || [];
    const curProv = selectedProv || (providers[0] ? providers[0].id : "openrouter");
    const provOpts = providers.map((p) => '<option value="' + p.id + '"' + (p.id === curProv ? " selected" : "") + '>' + p.name + '</option>').join("");

    body.innerHTML =
      '<div class="rb-r9-box rb-r9-col">' +
        '<div class="rb-r9-lbl">Gắn API Key nhanh (1 chạm Test &amp; Lưu)</div>' +
        '<div class="rb-r9-muted">Mẹo: Chỉ cần gắn 1 API Key <b>OpenRouter</b> là mở khoá gần như toàn bộ ~85/100 model trong kho (bao gồm rất nhiều model <code>:free</code>). Hoặc gắn key riêng của Gemini / Groq / OpenAI / DeepSeek / Claude.</div>' +
        '<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">' +
          '<select class="rb-r9-sel" data-prov>' + provOpts + '</select>' +
          '<input class="rb-r9-inp" data-lbl placeholder="Tên gợi nhớ (tự đặt nếu để trống)">' +
        '</div>' +
        '<input class="rb-r9-inp" type="password" data-key placeholder="Dán API Key (sk-or-v1-..., AIza..., gsk_..., sk-...)">' +
        '<input class="rb-r9-inp" data-base placeholder="Base URL (chỉ cần nhập nếu chọn Custom Endpoint)" style="display:' + (curProv === "custom" ? "block" : "none") + '">' +
        '<div class="rb-r9-row"><div class="rb-r9-muted" data-hint></div><button type="button" class="rb-r9-btn is-primary" data-save>Lưu &amp; Test ngay</button></div>' +
      '</div>' +
      '<div class="rb-r9-lbl" style="margin-bottom:7px">API Key đã gắn (' + accs.length + ')</div>' +
      '<div data-acclist></div>';

    const provSel = body.querySelector("[data-prov]");
    const baseInp = body.querySelector("[data-base]");
    const hintEl = body.querySelector("[data-hint]");
    const syncProv = () => {
      setSelectedProv(provSel.value);
      const p = providers.find((x) => x.id === provSel.value);
      baseInp.style.display = provSel.value === "custom" ? "block" : "none";
      hintEl.textContent = p && p.hint ? ("Lấy key tại: " + p.hint) : "";
    };
    provSel.onchange = syncProv;
    syncProv();

    body.querySelector("[data-save]").onclick = async (ev) => {
      const secret = body.querySelector("[data-key]").value.trim();
      if (!secret) return setStat("Hãy dán API Key vào ô trước.");
      ev.target.disabled = true;
      setStat("Đang lưu API Key...");
      const res = await api.saveAccount({
        provider: provSel.value,
        label: body.querySelector("[data-lbl]").value.trim() || (provSel.value.toUpperCase() + " Key"),
        secret,
        baseUrl: provSel.value === "custom" ? baseInp.value.trim() : ""
      }).catch((e) => ({ ok: false, error: String(e) }));
      if (!res || !res.ok) { ev.target.disabled = false; return setStat("Lỗi lưu: " + (res && res.error ? res.error : "")); }
      const newest = res.accounts && res.accounts[res.accounts.length - 1];
      setCur(res);
      if (newest && provSel.value !== "custom") {
        setStat("Đang kiểm tra kết nối Key mới...");
        const t = await api.testAccount(newest.id).catch((e) => ({ ok: false, error: String(e) }));
        const next = await api.status();
        if (next && next.ok) setCur(next);
        draw(t && t.ok ? ("Đã gắn & kiểm tra OK (" + t.model + ")!") : ("Đã lưu Key nhưng test báo: " + (t && t.error ? t.error : "")));
      } else {
        draw("Đã lưu API Key!");
      }
    };

    const list = body.querySelector("[data-acclist]");
    if (!accs.length) {
      list.innerHTML = '<div class="rb-r9-box"><div class="rb-r9-muted">Chưa có API Key nào được gắn.</div></div>';
      return;
    }
    for (const a of accs) {
      const row = document.createElement("div");
      row.className = "rb-r9-acc";
      row.innerHTML =
        '<div class="rb-r9-row">' +
          '<div>' +
            '<div class="rb-r9-lbl">' + a.label + ' <span class="rb-r9-pill">' + a.provider + '</span></div>' +
            '<div class="rb-r9-muted">' + a.secretMasked + ' · OK ' + a.hits + ' · Lỗi ' + a.errors + (a.lastError ? (' · ' + a.lastError) : '') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex:none">' +
            '<button type="button" class="rb-r9-btn" data-t>Test</button>' +
            '<button type="button" class="rb-r9-btn" data-tog>' + (a.enabled ? "Tắt" : "Bật") + '</button>' +
            '<button type="button" class="rb-r9-btn is-danger" data-del>Xoá</button>' +
          '</div>' +
        '</div>';
      row.querySelector("[data-t]").onclick = async (ev) => {
        ev.target.disabled = true;
        setStat("Đang test " + a.label + "...");
        const r = await api.testAccount(a.id).catch((e) => ({ ok: false, error: String(e) }));
        setStat(r && r.ok ? ("Kết nối OK (" + r.model + ")") : ("Test lỗi: " + (r && r.error ? r.error : "")));
        const next = await api.status();
        if (next && next.ok) setCur(next);
        ev.target.disabled = false;
      };
      row.querySelector("[data-tog]").onclick = async () => { const r = await api.saveAccount({ id: a.id, enabled: !a.enabled }); if (r && r.ok) { setCur(r); draw(); } };
      row.querySelector("[data-del]").onclick = async () => { const r = await api.removeAccount(a.id); if (r && r.ok) { setCur(r); draw(); } };
      list.appendChild(row);
    }
  }

  function renderApiLogsTab({ body, api, cur, setCur, setStat, draw }) {
    const logs = cur.logs || [];
    const logsHtml = logs.length
      ? logs.map((l) => {
          const t = new Date(l.ts || Date.now()).toLocaleTimeString("vi-VN");
          const ok = Number(l.status) < 400;
          return '<div class="rb-r9-acc"><div class="rb-r9-row"><div class="rb-r9-muted"><b>' + t + '</b> · <code>' + l.model + '</code> · ' + (l.account || "") + '</div><span class="rb-r9-pill ' + (ok ? "is-on" : "is-warn") + '">' + l.status + ' · ' + (l.ms || 0) + 'ms</span></div>' + (l.error ? '<div class="rb-r9-muted" style="color:#fca5a5">' + l.error + '</div>' : '') + '</div>';
        }).join("")
      : '<div class="rb-r9-muted">Chưa có request nào được ghi nhận.</div>';

    body.innerHTML =
      '<div class="rb-r9-box rb-r9-col">' +
        '<div class="rb-r9-row"><div><div class="rb-r9-lbl">Local API Key (dùng cho app ngoài trỏ vào ' + cur.baseUrl + ')</div><div class="rb-r9-muted"><code>' + cur.localApiKey + '</code></div></div>' +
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
      if (r && r.ok) { setCur(r); draw("Đã cập nhật cổng :" + r.port); }
      else setStat(r && r.error ? r.error : "Cổng không hợp lệ (1024-65535)");
    };
    body.querySelector("[data-auto]").onclick = async () => { const r = await api.setAutoStart(!cur.autoStart); if (r && r.ok) { setCur(r); draw(); } };
    body.querySelector("[data-auth]").onclick = async () => { const r = await api.setSettings({ requireAuth: !cur.requireAuth }); if (r && r.ok) { setCur(r); draw(); } };
    body.querySelector("[data-clogs]").onclick = async () => { const r = await api.clearLogs(); if (r && r.ok) { setCur(r); draw(); } };
  }

  window.__rbR9DashTabs = { renderModelsTab, renderApiKeysTab, renderApiLogsTab };
})();
