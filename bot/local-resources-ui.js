(() => {
  if (typeof window === "undefined") return;

  window.__rbInitResourcesUi = function ({ addMessage, entries, onBack, onOpenAi, onNotify }) {
    const api = window.rbResources;
    const chev = '<svg class="rb-cln-chev" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';

    function scrollBottom() {
      if (entries) entries.scrollTop = entries.scrollHeight;
    }

    function addFoot(card) {
      const w = document.createElement("div");
      w.className = "rb-back-row";
      const mb = document.createElement("button");
      mb.type = "button";
      mb.className = "rb-back-btn";
      mb.textContent = "← Quay trở về";
      mb.onclick = () => { if (typeof onBack === "function") onBack(); };
      w.appendChild(mb);
      card.appendChild(w);
    }

    async function renderTainguyen(existingCard) {
      const card = existingCard || (() => {
        const b = addMessage("");
        const c = document.createElement("div");
        c.className = "rb-cln-card";
        b.replaceChildren(c);
        return c;
      })();

      if (!api) {
        card.innerHTML = '<div class="rb-upd-ask">Chưa có cầu nối rbResources. Hãy khởi động lại Zalo.</div>';
        addFoot(card);
        return;
      }

      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Tài nguyên</span><span class="rb-r9-pill">Đang kiểm tra…</span></div>';
      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      renderContent(card, st);
      scrollBottom();
    }

    function renderContent(card, st) {
      const installed = !!(st && st.installed && st.activated);
      const running = !!(st && st.running);
      const accCount = st && Array.isArray(st.accounts) ? st.accounts.length : 0;
      const ver = (st && st.engineVersion) ? (" · v" + st.engineVersion) : "";
      const pillCls = running ? "is-on" : (installed ? "" : "is-warn");
      const pillTxt = running ? ("9Router :" + (st.port || 20128)) : (installed ? "9Router Tạm dừng" : "Chưa kích hoạt");

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<span class="rb-upd-title">Tài nguyên</span>' +
          '<span class="rb-r9-pill ' + pillCls + '">' + pillTxt + '</span>' +
        '</div>' +
        '<div class="rb-r9-stat" data-stat style="margin-bottom:2px"></div>' +
        '<div class="rb-r9-prog" data-progwrap style="display:none;margin-bottom:8px"><i data-progbar></i></div>' +
        '<div class="rb-cln-list" data-list></div>';

      const list = card.querySelector("[data-list]");
      const stat = card.querySelector("[data-stat]");
      const progWrap = card.querySelector("[data-progwrap]");
      const progBar = card.querySelector("[data-progbar]");
      let busy = false;

      const r9Row = document.createElement("button");
      r9Row.type = "button";
      r9Row.className = "rb-cln-opt";
      r9Row.innerHTML =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
          '<div class="rb-r9-logo">9R</div>' +
          '<div style="min-width:0">' +
            '<strong>9Router AI Gateway' + ver + '</strong>' +
            '<small>' + (installed
              ? ('Bấm để mở Dashboard 9Router · ' + accCount + ' tài khoản · ' + (running ? 'Đang chạy ngầm' : 'Đang tắt'))
              : 'Chưa kích hoạt · Bấm để tải gói chạy ngầm về máy') + '</small>' +
          '</div>' +
        '</div>' +
        (installed ? chev : '<span class="rb-r9-pill is-on" style="flex:none">Kích hoạt</span>');

      r9Row.onclick = async () => {
        if (busy) return;
        if (installed) {
          if (window.__rbOpenR9Dash) {
            window.__rbOpenR9Dash({
              api,
              state: st,
              onChanged: (next) => { if (next && next.ok) renderContent(card, next); },
              onOpenAi: () => onOpenAi && onOpenAi(card),
              onNotify
            });
          }
          return;
        }
        busy = true;
        progWrap.style.display = "block";
        const off = api.onProgress((p) => {
          if (p && typeof p.pct === "number") progBar.style.width = p.pct + "%";
          if (p && p.msg) stat.textContent = p.msg;
        });
        const res = await api.activate().catch((e) => ({ ok: false, error: String(e) }));
        off();
        busy = false;
        if (!res || !res.ok) {
          stat.textContent = "Lỗi kích hoạt: " + (res && res.error ? res.error : "Không rõ");
          return;
        }
        if (onNotify) onNotify("Đã tải và bật chạy ngầm 9Router");
        renderContent(card, res);
        if (window.__rbOpenR9Dash) {
          window.__rbOpenR9Dash({
            api,
            state: res,
            onChanged: (next) => { if (next && next.ok) renderContent(card, next); },
            onOpenAi: () => onOpenAi && onOpenAi(card),
            onNotify
          });
        }
      };
      list.appendChild(r9Row);

      const aiRow = document.createElement("button");
      aiRow.type = "button";
      aiRow.className = "rb-cln-opt";
      aiRow.innerHTML =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
          '<div class="rb-r9-logo is-ai">AI</div>' +
          '<div style="min-width:0">' +
            '<strong>Trợ lý AI (/ai)</strong>' +
            '<small>Chat trực tiếp với các model đã kết nối trong 9Router</small>' +
          '</div>' +
        '</div>' + chev;
      aiRow.onclick = () => { if (typeof onOpenAi === "function") onOpenAi(card); };
      list.appendChild(aiRow);

      addFoot(card);
    }

    return { renderTainguyen };
  };
})();
