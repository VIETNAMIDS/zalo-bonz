(() => {
  if (typeof window === "undefined") return;

  const SYS_PROMPT =
    "Trả lời bằng tiếng Việt tự nhiên, rõ ràng, dễ hiểu. " +
    "Khi giải thích hoặc viết code, trình bày gọn gàng, đặt toàn bộ mã nguồn trong fenced code block kèm tên ngôn ngữ (ví dụ ```js, ```python, ```html). " +
    "Không dùng ký tự trang trí thừa như %% hay tiêu đề rườm rà.";

  async function copyText(txt, btn) {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(txt);
      if (btn) { const o = btn.textContent; btn.textContent = "Đã copy"; setTimeout(() => { btn.textContent = o; }, 1400); }
    } catch {}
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
    const pendingImgs = [];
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
      if (!st || !st.installed || !st.activated || !conns.length) {
        const msg = !st || !st.installed || !st.activated
          ? "Vào <code>/tainguyen</code> bấm <b>Kích hoạt</b> rồi gắn nền tảng <b>xKiro / 9Router / API chính hãng</b> trước khi chat."
          : "Bạn chưa gắn kết nối AI nào. Bấm nút bên dưới để nối <b>xKiro</b>, <b>9Router</b> hoặc dán API Key chính hãng.";
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Trợ lý AI (/ai)</span><span class="rb-r9-pill is-warn">Chưa sẵn sàng</span></div>' +
          '<div class="rb-r9-box"><div class="rb-r9-muted">' + msg + '</div></div>' +
          '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-r9-btn is-primary" data-res>Mở /tainguyen</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';
        card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
        card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); onBack && onBack(); };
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
        '<div style="display:grid;grid-template-columns:1fr 0.9fr 1.5fr;gap:6px;margin-bottom:8px">' +
          '<select class="rb-r9-sel" data-conn>' + conns.map((c) => '<option value="' + c.id + '"' + (c.id === activeConn.id ? " selected" : "") + '>' + c.name + '</option>').join("") + '</select>' +
          '<input class="rb-r9-inp" data-mfind placeholder="Lọc model...">' +
          '<select class="rb-r9-sel" data-mod></select>' +
        '</div>' +
        '<div class="rb-ai-log" data-log></div>' +
        '<div class="rb-ai-thumbs" data-thumbs style="display:none"></div>' +
        '<div class="rb-r9-stat" data-stat></div>' +
        '<div class="rb-ai-compose">' +
          '<input type="file" accept="image/*" multiple data-file style="display:none">' +
          '<button type="button" class="rb-r9-btn" data-cap title="Chụp màn hình cắt vùng">Chụp</button>' +
          '<button type="button" class="rb-r9-btn" data-img title="Chọn ảnh từ máy">Ảnh</button>' +
          '<textarea class="rb-ai-ta" data-inp placeholder="Hỏi AI, viết code, hoặc Ctrl+V dán ảnh chụp màn hình..."></textarea>' +
          '<button type="button" class="rb-r9-btn is-primary" data-send>Gửi</button>' +
        '</div>' +
        '<div class="rb-back-row" style="gap:8px"><button type="button" class="rb-back-btn" data-res2>← Tài nguyên</button><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';

      const connSel = card.querySelector("[data-conn]");
      const modFind = card.querySelector("[data-mfind]");
      const modSel = card.querySelector("[data-mod]");
      const cIco = card.querySelector("[data-cico]");
      const cSub = card.querySelector("[data-csub]");
      const log = card.querySelector("[data-log]");
      const thumbs = card.querySelector("[data-thumbs]");
      const stat = card.querySelector("[data-stat]");
      const fileInp = card.querySelector("[data-file]");
      const inp = card.querySelector("[data-inp]");
      const sendBtn = card.querySelector("[data-send]");

      function syncModelsDropdown() {
        activeConn = conns.find((c) => c.id === connSel.value) || conns[0];
        const all = activeConn && activeConn.models && activeConn.models.length ? activeConn.models : ["gpt-4o-mini"];
        const q = modFind.value.trim().toLowerCase();
        const list = q ? all.filter((m) => m.toLowerCase().includes(q)) : all;
        const shown = list.length ? list : all;
        const chosen = shown.includes(modSel.value) ? modSel.value : (shown.includes(st.activeModel) ? st.activeModel : shown[0]);
        modSel.innerHTML = shown.map((m) => '<option value="' + m + '"' + (m === chosen ? " selected" : "") + '>' + m + '</option>').join("");
        cIco.innerHTML = ico(modSel.value || activeConn.type, 30);
        cSub.textContent = activeConn.name + " · " + shown.length + "/" + all.length + " model";
      }
      syncModelsDropdown();

      modFind.oninput = syncModelsDropdown;
      connSel.onchange = async () => { syncModelsDropdown(); await api.setActive({ connId: connSel.value, model: modSel.value }); };
      modSel.onchange = async () => { cIco.innerHTML = ico(modSel.value || activeConn.type, 30); await api.setActive({ connId: connSel.value, model: modSel.value }); };

      function paintThumbs() {
        thumbs.replaceChildren();
        thumbs.style.display = pendingImgs.length ? "flex" : "none";
        pendingImgs.forEach((src, i) => {
          const item = document.createElement("div");
          item.className = "rb-ai-thumb";
          item.innerHTML = '<img src="' + src + '" alt="cap"><button type="button" data-rm>×</button>';
          item.querySelector("[data-rm]").onclick = () => { pendingImgs.splice(i, 1); paintThumbs(); };
          thumbs.appendChild(item);
        });
      }

      function addImg(url) {
        if (!url) return;
        if (pendingImgs.length >= 4) pendingImgs.shift();
        pendingImgs.push(url);
        paintThumbs();
        stat.textContent = "Đã đính kèm " + pendingImgs.length + " ảnh. Nhập câu hỏi rồi bấm Gửi.";
      }

      function paintHistory() {
        log.replaceChildren();
        if (!history.length) {
          log.innerHTML = '<div class="rb-r9-muted" style="text-align:center;padding:12px">Sẵn sàng hỗ trợ viết code, giải thích lỗi và phân tích ảnh chụp màn hình (<b>Chụp</b> / <b>Ảnh</b> / <b>Ctrl+V</b>).</div>';
          return;
        }
        for (const msg of history) {
          const row = document.createElement("div");
          row.className = "rb-ai-row " + (msg.role === "user" ? "is-user" : "is-bot");
          const box = document.createElement("div");
          box.className = "rb-ai-msg " + (msg.role === "user" ? "is-user" : "is-bot");

          if (Array.isArray(msg.images) && msg.images.length) {
            const g = document.createElement("div");
            g.className = "rb-ai-uimgs";
            for (const s of msg.images) {
              const im = document.createElement("img");
              im.src = s; im.alt = "img";
              g.appendChild(im);
            }
            box.appendChild(g);
          }

          const bodyEl = document.createElement("div");
          bodyEl.className = "rb-ai-mdbody";
          if (msg.role === "assistant" && window.__rbRenderAiMd) window.__rbRenderAiMd(bodyEl, msg.content || "");
          else bodyEl.textContent = msg.content || "";
          box.appendChild(bodyEl);

          if (msg.role === "assistant" && msg.content) {
            const ft = document.createElement("div");
            ft.className = "rb-ai-msg-foot";
            const cp = document.createElement("button");
            cp.type = "button"; cp.className = "rb-ai-mini"; cp.textContent = "Copy toàn bộ";
            cp.onclick = (ev) => copyText(msg.content, ev.target);
            ft.appendChild(cp);
            box.appendChild(ft);
          }
          if (msg.role !== "user") {
            const modHtml = ico(msg.model || activeConn.type, 24);
            if (modHtml) { const s = document.createElement("span"); s.innerHTML = modHtml; row.appendChild(s.firstChild); }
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
      card.querySelector("[data-clr]").onclick = () => { if (!busy) { history.length = 0; pendingImgs.length = 0; paintThumbs(); paintHistory(); stat.textContent = ""; } };
      card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-res2]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); onBack && onBack(); };
      card.querySelector("[data-img]").onclick = () => fileInp.click();

      fileInp.onchange = async () => {
        for (const f of Array.from(fileInp.files || []).slice(0, 4)) {
          if (window.__rbReadImageFile) addImg(await window.__rbReadImageFile(f));
        }
        fileInp.value = "";
      };

      inp.onpaste = async (e) => {
        const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
        const imgItem = items.find((it) => it.type && it.type.startsWith("image/"));
        if (!imgItem) return;
        e.preventDefault();
        const file = imgItem.getAsFile();
        if (file && window.__rbReadImageFile) addImg(await window.__rbReadImageFile(file));
      };

      card.querySelector("[data-cap]").onclick = async () => {
        if (!api.captureScreen) return;
        const pane = document.querySelector(".rb-local-chat-pane");
        if (pane) pane.style.visibility = "hidden";
        await new Promise((r) => setTimeout(r, 170));
        const cap = await api.captureScreen().catch((e) => ({ ok: false, error: String(e) }));
        if (pane) pane.style.visibility = "";
        if (!cap || !cap.ok || !cap.dataUrl) {
          stat.textContent = "Chụp màn hình lỗi: " + (cap && cap.error ? cap.error : "");
          return;
        }
        if (window.__rbOpenScreenCrop) window.__rbOpenScreenCrop(cap.dataUrl, addImg);
        else addImg(cap.dataUrl);
      };

      async function sendPrompt() {
        const text = inp.value.trim();
        if ((!text && !pendingImgs.length) || busy) return;
        const imgs = pendingImgs.splice(0, pendingImgs.length);
        paintThumbs();
        busy = true;
        sendBtn.disabled = true;
        inp.value = "";
        stat.textContent = "Đang gọi " + modSel.value + "...";
        history.push({ role: "user", content: text || "Phân tích hình ảnh này.", images: imgs });
        const botMsg = { role: "assistant", content: "", model: modSel.value || activeConn.type };
        history.push(botMsg);
        paintHistory();

        const lastRow = log.lastElementChild;
        const bodyEl = lastRow ? lastRow.querySelector(".rb-ai-mdbody") : null;
        const reqId = "ai-" + Date.now();
        let lastRender = 0;
        const off = api.onChatDelta((d) => {
          if (!d || d.reqId !== reqId) return;
          botMsg.content += d.delta || "";
          const now = Date.now();
          if (bodyEl && now - lastRender > 90) {
            lastRender = now;
            if (window.__rbRenderAiMd) window.__rbRenderAiMd(bodyEl, botMsg.content);
            else bodyEl.textContent = botMsg.content;
            log.scrollTop = log.scrollHeight;
          }
        });

        const payloadMsgs = [{ role: "system", content: SYS_PROMPT }].concat(
          history.slice(0, -1).slice(-10).map((m, idx, arr) => ({
            role: m.role,
            content: m.content,
            images: idx === arr.length - 1 ? m.images : undefined
          }))
        );
        const res = await api.chat({ reqId, connId: connSel.value, model: modSel.value, stream: true, messages: payloadMsgs }).catch((e) => ({ ok: false, error: String(e) }));
        off();

        if (!res || !res.ok) {
          botMsg.content = "Lỗi: " + (res && res.error ? res.error : "Model không hỗ trợ ảnh hoặc mất kết nối.");
          stat.textContent = "Nếu gửi ảnh bị lỗi, hãy chọn model hỗ trợ Vision (GPT-4o, Gemini, Claude).";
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
