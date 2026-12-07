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

  function orbHtml(key, badge) {
    if (window.__rbModelIcon && window.__rbIconMap && window.__rbIconMap[key]) {
      return window.__rbModelIcon(key, 32);
    }
    const src = getBotAv();
    const img = src ? '<img src="' + src + '" alt="avatar">' : badge;
    return '<div class="rb-r9-avorb">' + img + '<span class="rb-r9-avbadge">' + badge + '</span></div>';
  }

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
      card.classList.remove("rb-r9c-wide");

      if (!api) {
        card.innerHTML = '<div class="rb-upd-ask">Chưa có cầu nối rbResources. Hãy khởi động lại Zalo.</div>';
        addFoot(card);
        return;
      }

      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Tài nguyên</span><span class="rb-r9-pill">Đang kiểm tra…</span></div>';
      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      if (st && st.icons && window.__rbSyncIcons) window.__rbSyncIcons(st.icons);
      renderContent(card, st);
      scrollBottom();
    }

    function renderContent(card, st) {
      card.classList.remove("rb-r9c-wide");
      const installed = !!(st && st.installed && st.activated);
      const running = !!(st && st.running);
      const accCount = st && Array.isArray(st.accounts) ? st.accounts.length : 0;
      const modCount = st && Array.isArray(st.models) ? st.models.length : 15;
      const pillCls = running ? "is-on" : (installed ? "" : "is-warn");
      const pillTxt = running ? ("API :" + (st.port || 20128)) : (installed ? "Đã tạm dừng" : "Chưa kích hoạt");

      if (st && st.icons && window.__rbSyncIcons) window.__rbSyncIcons(st.icons);
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' + orbHtml("ai-hub", "HUB") + '<span class="rb-upd-title">Tài nguyên</span></div>' +
          '<span class="rb-r9-pill ' + pillCls + '">' + pillTxt + '</span>' +
        '</div>' +
        '<div class="rb-r9-stat" data-stat style="margin-bottom:2px"></div>' +
        '<div class="rb-r9-prog" data-progwrap style="display:none"><i data-progbar></i></div>' +
        '<div class="rb-cln-list" data-list></div>';

      const list = card.querySelector("[data-list]");
      const stat = card.querySelector("[data-stat]");
      const progWrap = card.querySelector("[data-progwrap]");
      const progBar = card.querySelector("[data-progbar]");
      let busy = false;

      const hubRow = document.createElement("button");
      hubRow.type = "button";
      hubRow.className = "rb-cln-opt";
      hubRow.innerHTML =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
          orbHtml("gemini", "AI") +
          '<div style="min-width:0">' +
            '<strong>Gemini &amp; ChatGPT AI</strong>' +
            '<small>' + (installed
              ? ('Lưu tại ' + (st.installDir || "") + ' · ' + modCount + ' model · ' + accCount + ' Key · ' + (running ? 'Đang chạy ngầm' : 'Tạm dừng'))
              : 'Chưa kích hoạt · Bấm để tải model & iconapp về ' + (st && st.installDir ? st.installDir : "ổ cài Zalo")) + '</small>' +
          '</div>' +
        '</div>' +
        (installed ? chev : '<span class="rb-r9-pill is-on" style="flex:none">Kích hoạt</span>');

      const openInChat = (curSt) => {
        if (window.__rbOpenR9Dash) {
          window.__rbOpenR9Dash({
            card,
            entries,
            api,
            state: curSt,
            onBackResources: () => renderTainguyen(card),
            onBackMenu: onBack,
            onOpenAi: () => onOpenAi && onOpenAi(card),
            onNotify
          });
        }
      };

      hubRow.onclick = async () => {
        if (busy) return;
        if (installed) { openInChat(st); return; }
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
        if (onNotify) onNotify("Đã tải kho 100 Model AI & bật chạy ngầm");
        openInChat(res);
      };
      list.appendChild(hubRow);

      const aiRow = document.createElement("button");
      aiRow.type = "button";
      aiRow.className = "rb-cln-opt";
      aiRow.innerHTML =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
          orbHtml("openai", "AI") +
          '<div style="min-width:0">' +
            '<strong>Trợ lý AI (/ai)</strong>' +
            '<small>Chat trực tiếp với Google Gemini &amp; ChatGPT ngay trong Zalo</small>' +
          '</div>' +
        '</div>' + chev;
      aiRow.onclick = () => { if (typeof onOpenAi === "function") onOpenAi(card); };
      list.appendChild(aiRow);

      addFoot(card);
      scrollBottom();
    }

    return { renderTainguyen };
  };
})();
