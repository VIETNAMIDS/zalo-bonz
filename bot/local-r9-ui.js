(() => {
  if (typeof window === "undefined") return;

  async function copyText(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  window.__rbOpenR9Panel = function ({ card, api, state, onOpenAi, onBack }) {
    let cur = state;
    let tab = "auth";
    let offOAuth = null;

    function cleanup() {
      if (offOAuth) { try { offOAuth(); } catch {} offOAuth = null; }
    }

    function render() {
      cleanup();
      const running = !!cur.running;
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<span class="rb-upd-title">ruaxbonz 9Router</span>' +
          '<span class="rb-r9-pill ' + (running ? "is-on" : "is-warn") + '">' + (running ? ("Online :" + cur.port) : "Offline") + '</span>' +
        '</div>' +
        '<div class="rb-r9-tabs">' +
          '<button type="button" class="rb-r9-tab ' + (tab === "auth" ? "is-active" : "") + '" data-tab="auth">Login &amp; Tài khoản (' + (cur.accounts ? cur.accounts.length : 0) + ')</button>' +
          '<button type="button" class="rb-r9-tab ' + (tab === "api" ? "is-active" : "") + '" data-tab="api">API &amp; Fallback</button>' +
        '</div>' +
        '<div class="rb-r9-stat" data-stat></div>' +
        '<div data-body></div>' +
        '<div class="rb-back-row" style="gap:8px">' +
          '<button type="button" class="rb-back-btn" data-ai>Mở Chat /ai</button>' +
          '<button type="button" class="rb-back-btn" data-back>← Tài nguyên</button>' +
        '</div>';

      const stat = card.querySelector("[data-stat]");
      const body = card.querySelector("[data-body]");
      const setStat = (m) => { stat.textContent = m || ""; };

      for (const tBtn of card.querySelectorAll("[data-tab]")) {
        tBtn.onclick = () => { tab = tBtn.getAttribute("data-tab"); render(); };
      }
      card.querySelector("[data-ai]").onclick = () => { cleanup(); if (onOpenAi) onOpenAi(); };
      card.querySelector("[data-back]").onclick = () => { cleanup(); if (onBack) onBack(); };

      if (tab === "auth") renderAuthTab(body, setStat);
      else renderApiTab(body, setStat);
    }

    function renderAuthTab(body, setStat) {
      const providers = cur.providers || [];
      const optHtml = providers.map((p) => '<option value="' + p.id + '">' + p.name + '</option>').join("");
      body.innerHTML =
        '<div class="rb-r9-box">' +
          '<div class="rb-r9-row">' +
            '<div><div class="rb-r9-lbl">Đăng nhập nhanh OpenRouter (OAuth PKCE)</div><div class="rb-r9-muted">Mở trình duyệt đăng nhập 1 chạm, tự động nhận key dùng model free/paid.</div></div>' +
            '<div style="display:flex;gap:6px;flex:none">' +
              '<button type="button" class="rb-r9-btn is-primary" data-oauth>' + (cur.oauthPending ? "Đang chờ..." : "Login OAuth") + '</button>' +
              '<button type="button" class="rb-r9-btn" data-oauth-cancel style="' + (cur.oauthPending ? "" : "display:none") + '">Huỷ</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rb-r9-box rb-r9-col">' +
          '<div class="rb-r9-lbl">Thêm API Key Provider</div>' +
          '<div class="rb-r9-grid2">' +
            '<select class="rb-r9-sel" data-prov>' + optHtml + '</select>' +
            '<input class="rb-r9-inp" data-lbl placeholder="Tên gợi nhớ (VD: Key chính)">' +
          '</div>' +
          '<input class="rb-r9-inp" type="password" data-key placeholder="Dán API Key (sk-..., AIza..., gsk_..., sk-or-v1-...)">' +
          '<input class="rb-r9-inp" data-base placeholder="Base URL (chỉ cần điền nếu dùng Custom)">' +
          '<div class="rb-r9-row">' +
            '<input class="rb-r9-inp" data-mods placeholder="Model tuỳ chỉnh (cách nhau dấu phẩy, có thể bỏ trống)" style="flex:1">' +
            '<button type="button" class="rb-r9-btn is-primary" data-save-acc>Lưu Key</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-r9-list" data-acclist></div>';

      const provSel = body.querySelector("[data-prov]");
      const baseInp = body.querySelector("[data-base]");
      const syncBase = () => {
        const p = providers.find((x) => x.id === provSel.value);
        baseInp.style.display = provSel.value === "custom" ? "block" : "none";
        if (p && p.baseUrl) baseInp.value = p.baseUrl;
        else baseInp.value = "";
      };
      provSel.onchange = syncBase;
      syncBase();

      const oauthBtn = body.querySelector("[data-oauth]");
      const cancelBtn = body.querySelector("[data-oauth-cancel]");
      offOAuth = api.onOAuth(async (ev) => {
        if (!ev) return;
        if (ev.status === "pending") {
          oauthBtn.disabled = true;
          oauthBtn.textContent = "Đang chờ...";
          cancelBtn.style.display = "inline-block";
          setStat("Hãy hoàn tất đăng nhập OpenRouter trên trình duyệt...");
        } else if (ev.status === "success") {
          cur = await api.status();
          render();
        } else if (ev.status === "error" || ev.status === "cancelled") {
          oauthBtn.disabled = false;
          oauthBtn.textContent = "Login OAuth";
          cancelBtn.style.display = "none";
          setStat(ev.error ? ("OAuth: " + ev.error) : "Đã huỷ đăng nhập OAuth.");
        }
      });

      oauthBtn.onclick = async () => {
        oauthBtn.disabled = true;
        const r = await api.startOAuth({ label: "OpenRouter OAuth" }).catch((e) => ({ ok: false, error: String(e) }));
        if (!r || !r.ok) {
          oauthBtn.disabled = false;
          setStat("Không mở được OAuth: " + (r && r.error ? r.error : ""));
        }
      };
      cancelBtn.onclick = () => api.cancelOAuth();

      body.querySelector("[data-save-acc]").onclick = async () => {
        const secret = body.querySelector("[data-key]").value.trim();
        if (!secret) return setStat("Hãy dán API Key trước.");
        const modelsRaw = body.querySelector("[data-mods]").value.trim();
        const models = modelsRaw ? modelsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
        const res = await api.saveAccount({
          provider: provSel.value,
          label: body.querySelector("[data-lbl]").value.trim() || provSel.value.toUpperCase(),
          authType: "apikey",
          secret,
          baseUrl: provSel.value === "custom" ? baseInp.value.trim() : "",
          models
        }).catch((e) => ({ ok: false, error: String(e) }));
        if (res && res.ok) { cur = res; render(); }
        else setStat("Lỗi lưu: " + (res && res.error ? res.error : ""));
      };

      const accList = body.querySelector("[data-acclist]");
      const accounts = cur.accounts || [];
      if (!accounts.length) {
        accList.innerHTML = '<div class="rb-r9-muted" style="text-align:center;padding:8px">Chưa có tài khoản nào. Hãy Login OAuth hoặc dán API Key ở trên.</div>';
        return;
      }
      for (const a of accounts) {
        const el = document.createElement("div");
        el.className = "rb-r9-acc";
        const isCd = a.cooldownUntil && a.cooldownUntil > Date.now();
        el.innerHTML =
          '<div class="rb-r9-row">' +
            '<div>' +
              '<div class="rb-r9-lbl">' + a.label + ' <span class="rb-r9-pill">' + a.provider + ' · ' + a.authType + '</span></div>' +
              '<div class="rb-r9-muted">' + a.secretMasked + ' · OK ' + a.hits + ' · Lỗi ' + a.errors + (isCd ? ' · Cooldown' : '') + (a.lastError ? (' · ' + a.lastError) : '') + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;flex:none">' +
              '<button type="button" class="rb-r9-btn" data-t>Test</button>' +
              '<button type="button" class="rb-r9-btn" data-tog>' + (a.enabled ? "Tắt" : "Bật") + '</button>' +
              '<button type="button" class="rb-r9-btn is-danger" data-del>Xoá</button>' +
            '</div>' +
          '</div>';
        el.querySelector("[data-t]").onclick = async (ev) => {
          ev.target.disabled = true;
          setStat("Đang test " + a.label + "...");
          const r = await api.testAccount(a.id).catch((e) => ({ ok: false, error: String(e) }));
          setStat(r && r.ok ? ("Kết nối OK (" + r.model + ")") : ("Test lỗi: " + (r && r.error ? r.error : "")));
          cur = await api.status();
          ev.target.disabled = false;
        };
        el.querySelector("[data-tog]").onclick = async () => {
          const r = await api.saveAccount({ id: a.id, enabled: !a.enabled });
          if (r && r.ok) { cur = r; render(); }
        };
        el.querySelector("[data-del]").onclick = async () => {
          const r = await api.removeAccount(a.id);
          if (r && r.ok) { cur = r; render(); }
        };
        accList.appendChild(el);
      }
    }

    function renderApiTab(body, setStat) {
      const combos = cur.combos || [];
      const st = cur.stats || { totalReq: 0, okReq: 0, errReq: 0 };
      body.innerHTML =
        '<div class="rb-r9-box rb-r9-col">' +
          '<div class="rb-r9-row">' +
            '<div><div class="rb-r9-lbl">Local OpenAI Endpoint</div><div class="rb-r9-muted"><code>' + (cur.baseUrl || "http://127.0.0.1:20128/v1") + '</code></div></div>' +
            '<button type="button" class="rb-r9-btn" data-cp-url>Copy</button>' +
          '</div>' +
          '<div class="rb-r9-row">' +
            '<div><div class="rb-r9-lbl">Local API Key</div><div class="rb-r9-muted"><code>' + (cur.localApiKey || "") + '</code></div></div>' +
            '<div style="display:flex;gap:5px"><button type="button" class="rb-r9-btn" data-cp-key>Copy</button><button type="button" class="rb-r9-btn" data-regen>Đổi</button></div>' +
          '</div>' +
          '<div class="rb-r9-row">' +
            '<div class="rb-r9-muted">Thống kê: <b>' + st.totalReq + '</b> req · OK <b>' + st.okReq + '</b> · Lỗi <b>' + st.errReq + '</b></div>' +
            '<div style="display:flex;gap:5px">' +
              '<button type="button" class="rb-r9-btn" data-autostart>' + (cur.autoStart ? "Auto-start: Bật" : "Auto-start: Tắt") + '</button>' +
              '<button type="button" class="rb-r9-btn" data-authreq>' + (cur.requireAuth ? "Khoá Key: Bật" : "Khoá Key: Tắt") + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rb-r9-box rb-r9-col">' +
          '<div class="rb-r9-lbl">Combo Auto-Fallback (' + combos.length + ')</div>' +
          combos.map((c) => '<div class="rb-r9-acc"><div class="rb-r9-lbl">combo:' + c.name + '</div><div class="rb-r9-muted">' + c.targets.map((t) => t.provider + '/' + t.model).join(' → ') + '</div></div>').join("") +
        '</div>';

      body.querySelector("[data-cp-url]").onclick = async () => { await copyText(cur.baseUrl); setStat("Đã sao chép URL endpoint."); };
      body.querySelector("[data-cp-key]").onclick = async () => { await copyText(cur.localApiKey); setStat("Đã sao chép Local API Key."); };
      body.querySelector("[data-regen]").onclick = async () => { cur = await api.regenKey(); render(); };
      body.querySelector("[data-autostart]").onclick = async () => { cur = await api.setAutoStart(!cur.autoStart); render(); };
      body.querySelector("[data-authreq]").onclick = async () => { cur = await api.setSettings({ requireAuth: !cur.requireAuth }); render(); };
    }

    render();
  };
})();
