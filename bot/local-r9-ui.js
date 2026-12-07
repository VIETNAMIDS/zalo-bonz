(() => {
  if (typeof window === "undefined") return;

  async function cp(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  window.__rbOpenR9Dash = function ({ api, state, onChanged, onOpenAi, onNotify, initialTab }) {
    const oldMask = document.getElementById("rb-r9-dash-mask");
    if (oldMask) oldMask.remove();

    let cur = state;
    let tab = initialTab || "models";
    let filter = "all";
    let query = "";
    let selectedProv = "openrouter";

    const mask = document.createElement("div");
    mask.id = "rb-r9-dash-mask";
    document.body.appendChild(mask);

    function closeDash() {
      mask.remove();
    }

    mask.onclick = (e) => { if (e.target === mask) closeDash(); };

    function draw(initMsg) {
      const running = !!cur.running;
      const ver = cur.engineVersion ? ("v" + cur.engineVersion) : "";
      const modCount = cur.models ? cur.models.length : 100;
      const accCount = cur.accounts ? cur.accounts.length : 0;

      mask.innerHTML =
        '<div class="rb-r9d-shell">' +
          '<div class="rb-r9d-side">' +
            '<div class="rb-r9d-brand">' +
              '<div class="rb-r9-logo">100</div>' +
              '<div><div class="rb-r9-lbl">AI Hub ' + ver + '</div><div class="rb-r9-muted">ruaxbonz Edition</div></div>' +
            '</div>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "models" ? "is-active" : "") + '" data-nav="models"><span>100 Model AI</span><span class="rb-r9-pill">' + modCount + '</span></button>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "apikeys" ? "is-active" : "") + '" data-nav="apikeys"><span>Gắn API nhanh</span><span class="rb-r9-pill ' + (accCount ? "is-on" : "") + '">' + accCount + '</span></button>' +
            '<button type="button" class="rb-r9d-nav" data-goai><span>Trợ lý Chat (/ai)</span></button>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "api" ? "is-active" : "") + '" data-nav="api"><span>API &amp; Nhật ký</span></button>' +
            '<div class="rb-r9d-side-foot">' +
              '<button type="button" class="rb-r9-btn" data-upd>Cập nhật Model</button>' +
              '<button type="button" class="rb-r9-btn is-danger" data-uninst>Gỡ khỏi máy</button>' +
            '</div>' +
          '</div>' +
          '<div class="rb-r9d-main">' +
            '<div class="rb-r9d-top">' +
              '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
                '<span class="rb-r9-pill ' + (running ? "is-on" : "is-warn") + '">' + (running ? ("Online :" + cur.port) : "Tạm dừng") + '</span>' +
                '<div class="rb-r9d-ep"><code>' + (cur.baseUrl || "http://127.0.0.1:20128/v1") + '</code><button type="button" class="rb-ai-mini" data-cpurl>Copy</button></div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:7px">' +
                '<button type="button" class="rb-r9-btn" data-pwr>' + (running ? "Tạm dừng ngầm" : "Bật chạy ngầm") + '</button>' +
                '<button type="button" class="rb-r9-btn" data-close>Đóng ×</button>' +
              '</div>' +
            '</div>' +
            '<div style="padding:7px 17px 0"><div class="rb-r9-stat" data-stat>' + (initMsg || "") + '</div></div>' +
            '<div class="rb-r9d-body" data-body></div>' +
          '</div>' +
        '</div>';

      const stat = mask.querySelector("[data-stat]");
      const body = mask.querySelector("[data-body]");
      const setStat = (m) => { stat.textContent = m || ""; };

      for (const n of mask.querySelectorAll("[data-nav]")) {
        n.onclick = () => { tab = n.getAttribute("data-nav"); draw(); };
      }
      mask.querySelector("[data-close]").onclick = closeDash;
      mask.querySelector("[data-goai]").onclick = () => { closeDash(); if (onOpenAi) onOpenAi(); };
      mask.querySelector("[data-cpurl]").onclick = async () => { await cp(cur.baseUrl); setStat("Đã sao chép Endpoint."); };
      mask.querySelector("[data-pwr]").onclick = async (ev) => {
        ev.target.disabled = true;
        const r = await (running ? api.stop() : api.start()).catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) { cur = r; if (onChanged) onChanged(cur); draw(); }
        else { ev.target.disabled = false; setStat(r && r.error ? r.error : "Lỗi đổi trạng thái"); }
      };
      mask.querySelector("[data-upd]").onclick = async (ev) => {
        ev.target.disabled = true;
        const off = api.onProgress((p) => { if (p && p.msg) setStat(p.msg); });
        const r = await api.update().catch((e) => ({ ok: false, error: String(e) }));
        off();
        if (r && r.ok) { cur = r; if (onChanged) onChanged(cur); draw("Đã cập nhật kho 100 Model AI mới nhất!"); }
        else { ev.target.disabled = false; setStat("Lỗi cập nhật: " + (r && r.error ? r.error : "")); }
      };
      mask.querySelector("[data-uninst]").onclick = async (ev) => {
        if (!ev.target.dataset.ok) {
          ev.target.dataset.ok = "1";
          ev.target.textContent = "Bấm lại để xác nhận gỡ";
          return;
        }
        ev.target.disabled = true;
        const r = await api.uninstall({ wipeDb: false }).catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) {
          if (onChanged) onChanged(r);
          if (onNotify) onNotify("Đã gỡ kho Model AI khỏi máy");
          closeDash();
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
        setCur: (n) => { cur = n; if (onChanged) onChanged(cur); },
        setStat,
        draw,
        filter,
        setFilter: (v) => { filter = v; },
        query,
        setQuery: (v) => { query = v; },
        selectedProv,
        setSelectedProv: (v) => { selectedProv = v; },
        onPickKey: (prov) => { selectedProv = prov; tab = "apikeys"; draw("Dán API Key cho " + prov + " bên dưới rồi bấm Lưu & Test ngay."); },
        onOpenAi: () => { closeDash(); if (onOpenAi) onOpenAi(); }
      };
      if (tab === "models") tabs.renderModelsTab(ctx);
      else if (tab === "apikeys") tabs.renderApiKeysTab(ctx);
      else if (tab === "api") tabs.renderApiLogsTab(ctx);
    }

    draw();
  };

  window.__rbOpenR9Panel = (opts) => window.__rbOpenR9Dash(opts);
})();
