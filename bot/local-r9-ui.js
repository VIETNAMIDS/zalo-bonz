(() => {
  if (typeof window === "undefined") return;

  async function cp(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  window.__rbOpenR9Dash = function ({ api, state, onChanged, onOpenAi, onNotify }) {
    const oldMask = document.getElementById("rb-r9-dash-mask");
    if (oldMask) oldMask.remove();

    let cur = state;
    let tab = "providers";
    let addingProv = "";

    const mask = document.createElement("div");
    mask.id = "rb-r9-dash-mask";
    document.body.appendChild(mask);

    const offOAuth = api.onOAuth(async (ev) => {
      if (!ev || !mask.isConnected) return;
      if (ev.status === "success") {
        const next = await api.status();
        if (next && next.ok) {
          cur = next;
          if (onChanged) onChanged(cur);
          draw("Đăng nhập OpenRouter OAuth thành công!");
        }
      } else if (ev.status === "error" || ev.status === "cancelled") {
        const next = await api.status();
        if (next && next.ok) cur = next;
        draw(ev.error ? ("OAuth: " + ev.error) : "Đã huỷ đăng nhập OAuth.");
      }
    });

    function closeDash() {
      try { offOAuth(); } catch {}
      mask.remove();
    }

    mask.onclick = (e) => { if (e.target === mask) closeDash(); };

    function draw(initMsg) {
      const running = !!cur.running;
      const ver = cur.engineVersion ? ("v" + cur.engineVersion) : "";
      mask.innerHTML =
        '<div class="rb-r9d-shell">' +
          '<aside class="rb-r9d-side">' +
            '<div class="rb-r9d-brand">' +
              '<div class="rb-r9-logo">9R</div>' +
              '<div><div class="rb-r9-lbl">9Router ' + ver + '</div><div class="rb-r9-muted">ruaxbonz Edition</div></div>' +
            '</div>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "providers" ? "is-active" : "") + '" data-nav="providers">Providers &amp; Login</button>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "combos" ? "is-active" : "") + '" data-nav="combos">Combos Fallback</button>' +
            '<button type="button" class="rb-r9d-nav" data-goai>Trợ lý Chat (/ai)</button>' +
            '<button type="button" class="rb-r9d-nav ' + (tab === "api" ? "is-active" : "") + '" data-nav="api">API &amp; Nhật ký</button>' +
            '<div class="rb-r9d-side-foot">' +
              '<button type="button" class="rb-r9-btn" data-upd>Cập nhật 9Router</button>' +
              '<button type="button" class="rb-r9-btn is-danger" data-uninst>Gỡ 9Router</button>' +
            '</div>' +
          '</aside>' +
          '<section class="rb-r9d-main">' +
            '<header class="rb-r9d-top">' +
              '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
                '<span class="rb-r9-pill ' + (running ? "is-on" : "is-warn") + '">' + (running ? ("Online :" + cur.port) : "Tạm dừng") + '</span>' +
                '<div class="rb-r9d-ep"><code>' + (cur.baseUrl || "http://127.0.0.1:20128/v1") + '</code><button type="button" class="rb-ai-mini" data-cpurl>Copy</button></div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:7px">' +
                '<button type="button" class="rb-r9-btn" data-pwr>' + (running ? "Tạm dừng ngầm" : "Bật chạy ngầm") + '</button>' +
                '<button type="button" class="rb-r9-btn" data-close>Đóng ×</button>' +
              '</div>' +
            '</header>' +
            '<div style="padding:8px 17px 0"><div class="rb-r9-stat" data-stat>' + (initMsg || "") + '</div></div>' +
            '<div class="rb-r9d-body" data-body></div>' +
          '</section>' +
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
        if (r && r.ok) { cur = r; if (onChanged) onChanged(cur); draw("Đã cập nhật 9Router mới nhất!"); }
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
          if (onNotify) onNotify("Đã gỡ 9Router khỏi máy");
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
        addingProv,
        setAddingProv: (v) => { addingProv = v; }
      };
      if (tab === "providers") tabs.renderProvidersTab(ctx);
      else if (tab === "combos") tabs.renderCombosTab(ctx);
      else if (tab === "api") tabs.renderApiLogsTab(ctx);
    }

    draw();
  };

  window.__rbOpenR9Panel = (opts) => window.__rbOpenR9Dash(opts);
})();
