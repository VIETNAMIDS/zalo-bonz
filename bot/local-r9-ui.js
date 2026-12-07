(() => {
  if (typeof window === "undefined") return;

  function getBotAv() {
    try {
      const bg = document.querySelector(".rb-local-chat-pane .rb-local-avatar")?.style.backgroundImage || "";
      const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
      if (m && m[1]) return m[1];
    } catch {}
    return window.__rbAvatar || "";
  }

  async function cp(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  window.__rbOpenR9Dash = function ({ card, entries, api, state, onBackResources, onBackMenu, onOpenAi, onNotify, initialTab }) {
    if (!card) return;
    card.classList.add("rb-r9c-wide");

    let cur = state;
    let tab = initialTab || "models";
    let filter = "all";
    let query = "";
    let selectedProv = "gemini";

    function scrollBottom() {
      if (entries) entries.scrollTop = entries.scrollHeight;
    }

    function draw(initMsg) {
      if (cur && cur.icons && window.__rbSyncIcons) window.__rbSyncIcons(cur.icons);
      const running = !!cur.running;
      const ver = cur.engineVersion ? ("v" + cur.engineVersion) : "";
      const modCount = cur.models ? cur.models.length : 15;
      const accCount = cur.accounts ? cur.accounts.length : 0;
      const avSrc = getBotAv();
      const hubIco = (window.__rbModelIcon && window.__rbIconMap && window.__rbIconMap["ai-hub"])
        ? window.__rbModelIcon("ai-hub", 34)
        : '<div class="rb-r9-avorb">' + (avSrc ? '<img src="' + avSrc + '" alt="avatar">' : 'AI') + '<span class="rb-r9-avbadge">AI</span></div>';

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' +
            hubIco +
            '<div><div class="rb-upd-title">Gemini &amp; ChatGPT ' + ver + '</div><div class="rb-r9-muted">' + (cur.installDir ? ('Ổ cài: ' + cur.installDir + ' · ') : '') + modCount + ' model</div></div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px">' +
            '<span class="rb-r9-pill ' + (running ? "is-on" : "is-warn") + '">' + (running ? ("API :" + cur.port) : "Tạm dừng") + '</span>' +
            '<button type="button" class="rb-r9-btn" data-pwr>' + (running ? "Tắt ngầm" : "Bật ngầm") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-r9-row" style="margin-bottom:4px">' +
          '<div class="rb-r9-muted">Endpoint: <code>' + (cur.baseUrl || "http://127.0.0.1:20128/v1") + '</code></div>' +
          '<div style="display:flex;gap:5px"><button type="button" class="rb-ai-mini" data-cpurl>Copy URL</button><button type="button" class="rb-ai-mini" data-upd>Cập nhật Model</button><button type="button" class="rb-ai-mini" data-uninst>Gỡ</button></div>' +
        '</div>' +
        '<div class="rb-r9c-tabs">' +
          '<button type="button" class="rb-r9c-tab ' + (tab === "models" ? "is-active" : "") + '" data-nav="models">' + modCount + ' Model AI</button>' +
          '<button type="button" class="rb-r9c-tab ' + (tab === "apikeys" ? "is-active" : "") + '" data-nav="apikeys">Gắn API (' + accCount + ')</button>' +
          '<button type="button" class="rb-r9c-tab" data-goai>Chat (/ai)</button>' +
          '<button type="button" class="rb-r9c-tab ' + (tab === "api" ? "is-active" : "") + '" data-nav="api">API &amp; Logs</button>' +
        '</div>' +
        '<div class="rb-r9-stat" data-stat>' + (initMsg || "") + '</div>' +
        '<div data-body></div>' +
        '<div class="rb-back-row" style="gap:8px">' +
          (onBackResources ? '<button type="button" class="rb-back-btn" data-res>← Tài nguyên</button>' : '') +
          '<button type="button" class="rb-back-btn" data-back>← Quay trở về</button>' +
        '</div>';

      const stat = card.querySelector("[data-stat]");
      const body = card.querySelector("[data-body]");
      const setStat = (m) => { stat.textContent = m || ""; };

      for (const n of card.querySelectorAll("[data-nav]")) {
        n.onclick = () => { tab = n.getAttribute("data-nav"); draw(); };
      }
      card.querySelector("[data-goai]").onclick = () => { if (onOpenAi) onOpenAi(); };
      if (onBackResources) card.querySelector("[data-res]").onclick = () => { card.classList.remove("rb-r9c-wide"); onBackResources(); };
      card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); if (onBackMenu) onBackMenu(); };
      card.querySelector("[data-cpurl]").onclick = async () => { await cp(cur.baseUrl); setStat("Đã sao chép Endpoint."); };

      card.querySelector("[data-pwr]").onclick = async (ev) => {
        ev.target.disabled = true;
        const r = await (running ? api.stop() : api.start()).catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) { cur = r; draw(); }
        else { ev.target.disabled = false; setStat(r && r.error ? r.error : "Lỗi đổi trạng thái"); }
      };

      card.querySelector("[data-upd]").onclick = async (ev) => {
        ev.target.disabled = true;
        const off = api.onProgress((p) => { if (p && p.msg) setStat(p.msg); });
        const r = await api.update().catch((e) => ({ ok: false, error: String(e) }));
        off();
        if (r && r.ok) { cur = r; draw("Đã cập nhật kho 100 Model AI mới nhất!"); }
        else { ev.target.disabled = false; setStat("Lỗi cập nhật: " + (r && r.error ? r.error : "")); }
      };

      card.querySelector("[data-uninst]").onclick = async (ev) => {
        if (!ev.target.dataset.ok) {
          ev.target.dataset.ok = "1";
          ev.target.textContent = "Xác nhận gỡ?";
          return;
        }
        ev.target.disabled = true;
        const r = await api.uninstall({ wipeDb: false }).catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) {
          card.classList.remove("rb-r9c-wide");
          if (onNotify) onNotify("Đã gỡ kho Model AI");
          if (onBackResources) onBackResources();
        } else {
          ev.target.disabled = false;
          setStat("Lỗi gỡ: " + (r && r.error ? r.error : ""));
        }
      };

      const tabs = window.__rbR9DashTabs;
      if (!tabs) return;
      const ctx = {
        body,
        api,
        cur,
        setCur: (n) => { cur = n; },
        setStat,
        draw,
        filter,
        setFilter: (v) => { filter = v; },
        query,
        setQuery: (v) => { query = v; },
        selectedProv,
        setSelectedProv: (v) => { selectedProv = v; },
        onPickKey: (prov) => { selectedProv = prov; tab = "apikeys"; draw("Dán API Key cho " + prov + " bên dưới rồi bấm Lưu & Test ngay."); },
        onOpenAi: () => { if (onOpenAi) onOpenAi(); }
      };
      if (tab === "models") tabs.renderModelsTab(ctx);
      else if (tab === "apikeys") tabs.renderApiKeysTab(ctx);
      else if (tab === "api") tabs.renderApiLogsTab(ctx);
      scrollBottom();
    }

    draw();
  };

  window.__rbOpenR9Panel = (opts) => window.__rbOpenR9Dash(opts);
})();
