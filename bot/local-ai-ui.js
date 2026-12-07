(() => {
  if (typeof window === "undefined") return;

  async function copyText(txt) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(txt); return true; } } catch {}
    return false;
  }

  function getAvatars() {
    let botAv = window.__rbAvatar || "";
    try {
      const bg = document.querySelector(".rb-local-chat-pane .rb-local-avatar")?.style.backgroundImage || "";
      const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
      if (m && m[1]) botAv = m[1];
    } catch {}
    let userAv = "";
    try {
      userAv = document.querySelector(".nav__tabs__zalo img, #main-tab img, .zavatar-xxs img, .zavatar img")?.src || "";
    } catch {}
    return { botAv, userAv };
  }

  window.__rbInitAiUi = function ({ addMessage, entries, onBack, onOpenResources, onNotify }) {
    const api = window.rbResources;
    const history = [];
    let busy = false;

    function scrollBottom() {
      if (entries) entries.scrollTop = entries.scrollHeight;
    }

    async function renderAi(existingCard) {
      const card = existingCard || (() => {
        const b = addMessage("");
        const c = document.createElement("div");
        c.className = "rb-cln-card rb-r9c-wide";
        b.replaceChildren(c);
        return c;
      })();

      if (!api) {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối rbResources.</div>';
        return;
      }

      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      if (st && st.icons && window.__rbSyncIcons) window.__rbSyncIcons(st.icons);

      const conns = st && Array.isArray(st.connections) ? st.connections : [];
      if (!st || !st.installed || !st.activated) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Trợ lý AI (/ai)</span><span class="rb-r9-pill is-warn">Chưa kích hoạt</span></div>' +
          '<div class="rb-r9-box"><div class="rb-r9-muted">Vào <code>/tainguyen</code> bấm <b>Kích hoạt</b> rồi gắn nền tảng <b>xKiro / 9Router / API chính hãng</b> trước khi chat.</div></div>' +
          '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-r9-btn is-primary" data-res>Mở /tainguyen</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';
        card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
        card.querySelector("[data-back]").onclick = () => onBack && onBack();
        scrollBottom();
        return;
      }

      if (!conns.length) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Trợ lý AI (/ai)</span><span class="rb-r9-pill is-warn">Chưa nối API</span></div>' +
          '<div class="rb-r9-box"><div class="rb-r9-muted">Bạn chưa gắn kết nối AI nào. Bấm nút bên dưới để nối <b>xKiro</b>, <b>9Router</b> hoặc dán API Key <b>Gemini / ChatGPT / Claude</b>.</div></div>' +
          '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-r9-btn is-primary" data-res>Gắn API / Nền tảng ngay</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';
        card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
        card.querySelector("[data-back]").onclick = () => onBack && onBack();
        scrollBottom();
        return;
      }

      let activeConn = conns.find((c) => c.id === st.activeConnId) || conns[0];
      const { botAv, userAv } = getAvatars();
      const ico = (k, sz) => (window.__rbModelIcon ? window.__rbModelIcon(k, sz) : "");

      card.classList.add("rb-r9c-wide");
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' +
            '<span data-cico style="display:inline-flex">' + ico(activeConn.type, 30) + '</span>' +
            '<div><div class="rb-upd-title">Trợ lý AI (/ai)</div><div class="rb-r9-muted" data-csub>' + activeConn.name + '</div></div>' +
          '</div>' +
          '<div style="display:flex;gap:6px"><button type="button" class="rb-r9-btn" data-res>Kết nối</button><button type="button" class="rb-r9-btn" data-clr>Xoá chat</button></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:7px;margin-bottom:8px">' +
          '<select class="rb-r9-sel" data-conn>' + conns.map((c) => '<option value="' + c.id + '"' + (c.id === activeConn.id ? " selected" : "") + '>' + c.name + '</option>').join("") + '</select>' +
          '<select class="rb-r9-sel" data-mod></select>' +
        '</div>' +
        '<div class="rb-ai-log" data-log></div>' +
        '<div class="rb-r9-stat" data-stat></div>' +
        '<div class="rb-ai-compose">' +
          '<textarea class="rb-ai-ta" data-inp placeholder="Nhập câu hỏi cho AI (Enter gửi, Shift+Enter xuống dòng)..."></textarea>' +
          '<button type="button" class="rb-r9-btn is-primary" data-send>Gửi</button>' +
        '</div>' +
        '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-back-btn" data-res2>← Tài nguyên</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';

      const connSel = card.querySelector("[data-conn]");
      const modSel = card.querySelector("[data-mod]");
      const cIco = card.querySelector("[data-cico]");
      const cSub = card.querySelector("[data-csub]");
      const log = card.querySelector("[data-log]");
      const stat = card.querySelector("[data-stat]");
      const inp = card.querySelector("[data-inp]");
      const sendBtn = card.querySelector("[data-send]");

      function syncModelsDropdown() {
        activeConn = conns.find((c) => c.id === connSel.value) || conns[0];
        const list = activeConn && activeConn.models && activeConn.models.length ? activeConn.models : ["gpt-4o-mini"];
        const chosen = st.activeModel && list.includes(st.activeModel) ? st.activeModel : list[0];
        modSel.innerHTML = list.map((m) => '<option value="' + m + '"' + (m === chosen ? " selected" : "") + '>' + m + '</option>').join("");
        cIco.innerHTML = ico(modSel.value || activeConn.type, 30);
        cSub.textContent = activeConn.name + " · " + list.length + " model";
      }
      syncModelsDropdown();

      connSel.onchange = async () => {
        syncModelsDropdown();
        await api.setActive({ connId: connSel.value, model: modSel.value });
      };
      modSel.onchange = async () => {
        cIco.innerHTML = ico(modSel.value || activeConn.type, 30);
        await api.setActive({ connId: connSel.value, model: modSel.value });
      };

      function paintHistory() {
        log.replaceChildren();
        if (!history.length) {
          log.innerHTML = '<div class="rb-r9-muted" style="text-align:center;padding:12px">Đang dùng <b>' + activeConn.name + '</b> · Model <code>' + modSel.value + '</code>. Gõ câu hỏi để bắt đầu.</div>';
          return;
        }
        for (const msg of history) {
          const row = document.createElement("div");
          row.className = "rb-ai-row " + (msg.role === "user" ? "is-user" : "is-bot");
          const box = document.createElement("div");
          box.className = "rb-ai-msg " + (msg.role === "user" ? "is-user" : "is-bot");
          const pre = document.createElement("div");
          pre.textContent = msg.content || "";
          box.appendChild(pre);
          if (msg.role === "assistant" && msg.content) {
            const ft = document.createElement("div");
            ft.className = "rb-ai-msg-foot";
            const cp = document.createElement("button");
            cp.type = "button"; cp.className = "rb-ai-mini"; cp.textContent = "Copy";
            cp.onclick = async () => { await copyText(msg.content); stat.textContent = "Đã sao chép."; };
            ft.appendChild(cp);
            box.appendChild(ft);
          }
          if (msg.role !== "user") {
            const modHtml = ico(msg.model || activeConn.type, 24);
            if (modHtml) {
              const s = document.createElement("span");
              s.innerHTML = modHtml;
              row.appendChild(s.firstChild);
            }
          }
          row.appendChild(box);
          if (msg.role === "user" && (userAv || botAv)) {
            const im = document.createElement("img");
            im.className = "rb-ai-miniav"; im.src = userAv || botAv; im.alt = "me";
            row.appendChild(im);
          }
          log.appendChild(row);
        }
        log.scrollTop = log.scrollHeight;
      }

      paintHistory();
      card.querySelector("[data-clr]").onclick = () => { if (!busy) { history.length = 0; paintHistory(); stat.textContent = ""; } };
      card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-res2]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); onBack && onBack(); };

      async function sendPrompt() {
        const text = inp.value.trim();
        if (!text || busy) return;
        busy = true;
        sendBtn.disabled = true;
        inp.value = "";
        stat.textContent = "Đang gọi " + modSel.value + " (" + activeConn.name + ")...";
        history.push({ role: "user", content: text });
        const botMsg = { role: "assistant", content: "", model: modSel.value || activeConn.type };
        history.push(botMsg);
        paintHistory();

        const lastRow = log.lastElementChild;
        const botEl = lastRow ? lastRow.querySelector(".rb-ai-msg > div") : null;
        const reqId = "ai-" + Date.now();
        const off = api.onChatDelta((d) => {
          if (!d || d.reqId !== reqId) return;
          botMsg.content += d.delta || "";
          if (botEl) { botEl.textContent = botMsg.content; log.scrollTop = log.scrollHeight; }
        });

        const res = await api.chat({
          reqId,
          connId: connSel.value,
          model: modSel.value,
          stream: true,
          messages: history.slice(0, -1).slice(-12)
        }).catch((e) => ({ ok: false, error: String(e) }));
        off();

        if (!res || !res.ok) {
          botMsg.content = "Lỗi: " + (res && res.error ? res.error : "Không kết nối được server");
          stat.textContent = "Kiểm tra lại kết nối / API Key ở mục Tài nguyên.";
        } else {
          if (!botMsg.content && res.text) botMsg.content = res.text;
          stat.textContent = "Xong · " + (res.connName || activeConn.name) + " (" + (res.model || modSel.value) + ")";
          if (onNotify) onNotify("AI đã trả lời xong");
        }
        paintHistory();
        busy = false;
        sendBtn.disabled = false;
        inp.focus();
      }

      sendBtn.onclick = sendPrompt;
      inp.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendPrompt(); } };
      scrollBottom();
    }

    return { renderAi };
  };
})();
