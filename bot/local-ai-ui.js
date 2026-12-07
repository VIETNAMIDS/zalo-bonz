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
        c.className = "rb-cln-card";
        b.replaceChildren(c);
        return c;
      })();

      if (!api) {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối rbResources.</div>';
        return;
      }

      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      if (st && st.icons && window.__rbSyncIcons) window.__rbSyncIcons(st.icons);
      if (!st || !st.installed || !st.activated) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Trợ lý AI (/ai)</span><span class="rb-r9-pill is-warn">Chưa kích hoạt</span></div>' +
          '<div class="rb-r9-box"><div class="rb-r9-muted">Tính năng <b>/ai</b> sử dụng engine <b>9Router</b> riêng của ruaxbonz. Hãy vào <code>/tainguyen</code> bấm <b>Kích hoạt</b> để tải và chạy ngầm trước khi sử dụng.</div></div>' +
          '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-r9-btn is-primary" data-res>Mở /tainguyen ngay</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';
        card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
        card.querySelector("[data-back]").onclick = () => onBack && onBack();
        scrollBottom();
        return;
      }

      const models = st.models && st.models.length ? st.models : [{ id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", ready: false }];
      const curModel = st.activeModel && models.some((m) => m.id === st.activeModel) ? st.activeModel : (models.find((m) => m.ready) || models[0]).id;
      const hasAcc = st.accounts && st.accounts.length > 0;

      const { botAv, userAv } = getAvatars();
      const avOrb = '<div class="rb-r9-avorb">' + (botAv ? '<img src="' + botAv + '" alt="avatar">' : 'AI') + '<span class="rb-r9-avbadge">AI</span></div>';

      card.classList.add("rb-r9c-wide");
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' + avOrb + '<span class="rb-upd-title">Trợ lý AI · Gemini &amp; ChatGPT</span></div>' +
          '<span class="rb-r9-pill ' + (hasAcc ? "is-on" : "is-warn") + '">' + (hasAcc ? (st.accounts.length + " API Key") : "Chưa gắn API Key") + '</span>' +
        '</div>' +
        '<div class="rb-r9-row" style="margin-bottom:8px;gap:6px">' +
          '<span data-modico style="display:inline-flex"></span>' +
          '<select class="rb-r9-sel" data-mod style="flex:1">' + models.map((m) => '<option value="' + m.id + '"' + (m.id === curModel ? " selected" : "") + '>' + (m.ready ? "✓ " : "○ ") + m.name + ' (' + m.id + ')</option>').join("") + '</select>' +
          '<button type="button" class="rb-r9-btn" data-cfg>Kho Model &amp; API</button>' +
          '<button type="button" class="rb-r9-btn" data-clr>Xoá</button>' +
        '</div>' +
        '<div class="rb-ai-log" data-log></div>' +
        '<div class="rb-r9-stat" data-stat></div>' +
        '<div class="rb-ai-compose">' +
          '<textarea class="rb-ai-ta" data-inp placeholder="' + (hasAcc ? "Nhập câu hỏi cho AI (Enter gửi, Shift+Enter xuống dòng)..." : "Hãy bấm Kho Model & API để dán API Key trước...") + '"></textarea>' +
          '<button type="button" class="rb-r9-btn is-primary" data-send>Gửi</button>' +
        '</div>' +
        '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-back-btn" data-res>Tài nguyên</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';

      const log = card.querySelector("[data-log]");
      const stat = card.querySelector("[data-stat]");
      const sel = card.querySelector("[data-mod]");
      const modIco = card.querySelector("[data-modico]");
      const inp = card.querySelector("[data-inp]");
      const sendBtn = card.querySelector("[data-send]");
      const syncModIcon = () => { if (modIco && window.__rbModelIcon) modIco.innerHTML = window.__rbModelIcon(sel.value, 30); };
      syncModIcon();

      function paintHistory() {
        log.replaceChildren();
        if (!history.length) {
          log.innerHTML = '<div class="rb-r9-muted" style="text-align:center;padding:12px">Sẵn sàng trò chuyện qua 9Router cục bộ. Có thể hỏi viết tin nhắn, dịch thuật, sửa code...</div>';
          return;
        }
        for (const msg of history) {
          const row = document.createElement("div");
          row.className = "rb-ai-row " + (msg.role === "user" ? "is-user" : "is-bot");
          const avSrc = msg.role === "user" ? (userAv || botAv) : botAv;
          const box = document.createElement("div");
          box.className = "rb-ai-msg " + (msg.role === "user" ? "is-user" : "is-bot");
          const pre = document.createElement("div");
          pre.textContent = msg.content || "";
          box.appendChild(pre);
          if (msg.role === "assistant" && msg.content) {
            const ft = document.createElement("div");
            ft.className = "rb-ai-msg-foot";
            const cp = document.createElement("button");
            cp.type = "button";
            cp.className = "rb-ai-mini";
            cp.textContent = "Copy";
            cp.onclick = async () => { await copyText(msg.content); stat.textContent = "Đã sao chép câu trả lời."; };
            ft.appendChild(cp);
            box.appendChild(ft);
          }
          if (msg.role !== "user") {
            const modAv = msg.model && window.__rbModelIcon ? window.__rbModelIcon(msg.model, 24) : "";
            if (modAv) {
              const wrapIco = document.createElement("span");
              wrapIco.innerHTML = modAv;
              row.appendChild(wrapIco.firstChild);
            } else if (avSrc) {
              const im = document.createElement("img");
              im.className = "rb-ai-miniav"; im.src = avSrc; im.alt = "bot";
              row.appendChild(im);
            }
          }
          row.appendChild(box);
          if (msg.role === "user" && avSrc) {
            const im = document.createElement("img");
            im.className = "rb-ai-miniav"; im.src = avSrc; im.alt = "me";
            row.appendChild(im);
          }
          log.appendChild(row);
        }
        log.scrollTop = log.scrollHeight;
      }

      paintHistory();
      sel.onchange = () => { syncModIcon(); api.setSettings({ activeModel: sel.value }); };
      card.querySelector("[data-clr]").onclick = () => { if (!busy) { history.length = 0; paintHistory(); stat.textContent = ""; } };
      card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-back]").onclick = () => onBack && onBack();
      card.querySelector("[data-cfg]").onclick = () => {
        if (window.__rbOpenR9Panel) {
          window.__rbOpenR9Panel({ card, entries, api, state: st, onBackResources: () => onOpenResources && onOpenResources(card), onBackMenu: onBack, onOpenAi: () => renderAi(card) });
        }
      };

      async function sendPrompt() {
        const text = inp.value.trim();
        if (!text || busy) return;
        if (!hasAcc) { stat.textContent = "Bạn chưa thêm tài khoản/API Key. Bấm nút 9Router phía trên để cấu hình."; return; }
        busy = true;
        sendBtn.disabled = true;
        inp.value = "";
        stat.textContent = "Đang gọi " + sel.value + "...";
        history.push({ role: "user", content: text });
        const botMsg = { role: "assistant", content: "", model: sel.value };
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
          model: sel.value,
          stream: true,
          messages: history.slice(0, -1).slice(-12)
        }).catch((e) => ({ ok: false, error: String(e) }));
        off();

        if (!res || !res.ok) {
          botMsg.content = "Lỗi: " + (res && res.error ? res.error : "Không kết nối được provider");
          stat.textContent = "Thử đổi model hoặc kiểm tra lại Key trong 9Router.";
        } else {
          if (!botMsg.content && res.text) botMsg.content = res.text;
          stat.textContent = "Đã trả lời xong (" + (res.model || sel.value) + ").";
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
