(() => {
  if (typeof window === "undefined") return;

  const SYS_PROMPT =
    "Trả lời bằng tiếng Việt tự nhiên, rõ ràng, dễ hiểu. " +
    "Khi giải thích hoặc viết code, trình bày gọn gàng, đặt toàn bộ mã nguồn trong fenced code block kèm tên ngôn ngữ (ví dụ ```js, ```python, ```html). " +
    "Không dùng ký tự trang trí thừa như %% hay tiêu đề rườm rà.";

  const VISION_RE = /(gpt-4o|gpt-4\.1|gpt-[56]|o[134]|claude-3|claude-sonnet|claude-opus|gemini|omni|vision|vl|pixtral|multimodal)/i;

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

  function getConnModels(conn) {
    if (conn && Array.isArray(conn.modelMeta) && conn.modelMeta.length) return conn.modelMeta;
    const raw = conn && Array.isArray(conn.models) && conn.models.length ? conn.models : ["gpt-4o-mini"];
    return raw.map((id) => ({
      id,
      name: id,
      tier: (id.endsWith(":free") || (conn && conn.type === "gemini")) ? "free" : "paid",
      vision: VISION_RE.test(id)
    }));
  }

  window.__rbInitAiUi = function ({ addMessage, entries, onBack, onOpenResources, onNotify }) {
    const api = window.rbResources;
    const history = [];
    const pendingImgs = [];
    let busy = false;
    let activeReqId = "";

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
      let currentModel = st.activeModel || "";
      let tier = "all";
      const initList = getConnModels(activeConn);
      if (initList.some((m) => m.tier === "free") && initList.some((m) => m.tier === "paid")) {
        const curObj = initList.find((m) => m.id === currentModel);
        tier = curObj ? curObj.tier : "free";
      }

      const { botAv, userAv } = getAvatars();
      const ico = (k, sz) => (window.__rbModelIcon ? window.__rbModelIcon(k, sz) : "");

      card.classList.add("rb-r9c-wide");
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' +
            '<span data-cico style="display:inline-flex">' + ico(activeConn.type, 28) + '</span>' +
            '<div><div class="rb-upd-title">Trợ lý AI (/ai)</div><div class="rb-r9-muted" data-csub>' + activeConn.name + '</div></div>' +
          '</div>' +
          '<div style="display:flex;gap:6px"><button type="button" class="rb-r9-btn" data-res>Kết nối</button><button type="button" class="rb-r9-btn" data-clr>Xoá chat</button></div>' +
        '</div>' +
        '<div class="rb-r9-row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">' +
          '<div class="rb-ai-tiers" data-tiers></div>' +
          '<span class="rb-r9-muted" data-tcount></span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 0.85fr 1.55fr;gap:6px;margin-bottom:7px">' +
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

      const tiersEl = card.querySelector("[data-tiers]");
      const tcountEl = card.querySelector("[data-tcount]");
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

      function syncMeta() {
        const list = getConnModels(activeConn);
        const obj = list.find((m) => m.id === modSel.value);
        const vis = obj ? obj.vision : VISION_RE.test(modSel.value);
        const tierLbl = obj ? (obj.tier === "free" ? "Miễn phí" : "Trả phí") : "";
        cIco.innerHTML = ico(modSel.value || activeConn.type, 28);
        cSub.textContent = activeConn.name + (tierLbl ? (" · " + tierLbl) : "") + (vis ? " · Xem ảnh OK" : " · Chỉ chữ");
      }

      function paintTiers(all) {
        const freeN = all.filter((m) => m.tier === "free").length;
        const paidN = all.filter((m) => m.tier === "paid").length;
        const tabs = [
          { id: "free", label: "Miễn phí (" + freeN + ")" },
          { id: "paid", label: "Trả phí (" + paidN + ")" },
          { id: "all", label: "Tất cả (" + all.length + ")" }
        ];
        tiersEl.innerHTML = tabs.map((t) =>
          '<button type="button" class="rb-r9d-fbtn ' + (tier === t.id ? "is-active" : "") + '" data-t="' + t.id + '">' + t.label + '</button>'
        ).join("");
        for (const b of tiersEl.querySelectorAll("[data-t]")) {
          b.onclick = () => {
            tier = b.getAttribute("data-t");
            syncModelsDropdown(true);
            api.setActive({ connId: connSel.value, model: modSel.value });
          };
        }
      }

      function syncModelsDropdown(fromUserTier) {
        activeConn = conns.find((c) => c.id === connSel.value) || conns[0];
        const all = getConnModels(activeConn);
        paintTiers(all);
        const byTier = tier === "all" ? all : all.filter((m) => m.tier === tier);
        const pool = byTier.length ? byTier : all;
        const q = modFind.value.trim().toLowerCase();
        const filtered = q ? pool.filter((m) => m.id.toLowerCase().includes(q) || (m.name || "").toLowerCase().includes(q)) : pool;
        const shown = filtered.length ? filtered : pool;
        if (shown.some((m) => m.id === currentModel)) {
          modSel.value = currentModel;
        } else if (!fromUserTier && shown.some((m) => m.id === st.activeModel)) {
          currentModel = st.activeModel;
        } else {
          currentModel = shown[0] ? shown[0].id : "";
        }
        modSel.innerHTML = shown.map((m) =>
          '<option value="' + m.id + '"' + (m.id === currentModel ? " selected" : "") + '>' + (m.vision ? "👁 " : "") + m.id + '</option>'
        ).join("");
        modSel.value = currentModel;
        tcountEl.textContent = shown.length + "/" + all.length + " model";
        syncMeta();
      }
      syncModelsDropdown(false);

      modFind.oninput = () => syncModelsDropdown(false);
      connSel.onchange = async () => {
        currentModel = "";
        syncModelsDropdown(false);
        await api.setActive({ connId: connSel.value, model: modSel.value });
      };
      modSel.onchange = async () => {
        currentModel = modSel.value;
        syncMeta();
        await api.setActive({ connId: connSel.value, model: currentModel });
      };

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
        const obj = getConnModels(activeConn).find((m) => m.id === currentModel);
        const vis = obj ? obj.vision : VISION_RE.test(currentModel);
        if (!vis) {
          const freeVis = getConnModels(activeConn).find((m) => m.tier === "free" && m.vision);
          stat.innerHTML = "Đã đính kèm ảnh. Model đang chọn có thể không xem được ảnh" + (freeVis ? ' — <a href="#" data-swvis style="color:#38bdf8;text-decoration:underline">Dùng ' + freeVis.id + ' (Free)</a>' : ".");
          const lnk = stat.querySelector("[data-swvis]");
          if (lnk && freeVis) lnk.onclick = (ev) => {
            ev.preventDefault();
            tier = "free"; currentModel = freeVis.id; modFind.value = "";
            syncModelsDropdown(true);
            api.setActive({ connId: connSel.value, model: currentModel });
            stat.textContent = "Đã chuyển sang " + currentModel + " (Free · Xem ảnh).";
          };
        } else {
          stat.textContent = "Đã đính kèm " + pendingImgs.length + " ảnh · Sẵn sàng gửi tới " + currentModel;
        }
      }

      function paintHistory() {
        log.replaceChildren();
        if (!history.length) {
          log.innerHTML = '<div class="rb-r9-muted" style="text-align:center;padding:12px">Chọn chế độ <b>Miễn phí</b> hoặc <b>Trả phí</b> phía trên rồi đặt câu hỏi, viết code hoặc gửi ảnh chụp màn hình.</div>';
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

          if (msg.role === "assistant" && msg.content && !msg.isError) {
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
      card.querySelector("[data-clr]").onclick = () => {
        if (busy && activeReqId && api.cancelChat) api.cancelChat(activeReqId);
        history.length = 0; pendingImgs.length = 0; paintThumbs(); paintHistory(); stat.textContent = "";
      };
      card.querySelector("[data-res]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-res2]").onclick = () => onOpenResources && onOpenResources(card);
      card.querySelector("[data-back]").onclick = () => {
        if (busy && activeReqId && api.cancelChat) api.cancelChat(activeReqId);
        card.classList.remove("rb-r9c-wide"); onBack && onBack();
      };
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
        if (busy) {
          if (activeReqId && api.cancelChat) { await api.cancelChat(activeReqId); stat.textContent = "Đã dừng phản hồi."; }
          return;
        }
        const text = inp.value.trim();
        if (!text && !pendingImgs.length) return;
        const imgs = pendingImgs.splice(0, pendingImgs.length);
        paintThumbs();

        busy = true;
        sendBtn.textContent = "Dừng";
        sendBtn.className = "rb-r9-btn is-danger";
        inp.value = "";
        const usedModel = modSel.value || currentModel;
        stat.textContent = "Đang gọi " + usedModel + "...";
        history.push({ role: "user", content: text || "Phân tích hình ảnh này.", images: imgs });
        const botMsg = { role: "assistant", content: "", model: usedModel || activeConn.type, isError: false };
        history.push(botMsg);
        paintHistory();

        const lastRow = log.lastElementChild;
        const bodyEl = lastRow ? lastRow.querySelector(".rb-ai-mdbody") : null;
        activeReqId = "ai-" + Date.now();
        const myReq = activeReqId;
        let lastRender = 0;
        const off = api.onChatDelta((d) => {
          if (!d || d.reqId !== myReq) return;
          botMsg.content += d.delta || "";
          const now = Date.now();
          if (bodyEl && now - lastRender > 85) {
            lastRender = now;
            if (window.__rbRenderAiMd) window.__rbRenderAiMd(bodyEl, botMsg.content);
            else bodyEl.textContent = botMsg.content;
            log.scrollTop = log.scrollHeight;
          }
        });

        const cleanHist = history.slice(0, -1).filter((m) => !m.isError).slice(-10);
        const payloadMsgs = [{ role: "system", content: SYS_PROMPT }].concat(
          cleanHist.map((m, idx, arr) => ({
            role: m.role,
            content: m.content,
            images: idx === arr.length - 1 ? m.images : undefined
          }))
        );
        const res = await api.chat({ reqId: myReq, connId: connSel.value, model: usedModel, stream: true, messages: payloadMsgs }).catch((e) => ({ ok: false, error: String(e) }));
        off();
        activeReqId = "";

        if (!res || !res.ok) {
          botMsg.isError = true;
          botMsg.content = "Lỗi: " + (res && res.error ? res.error : "Kết nối bị gián đoạn.");
          stat.textContent = "Nếu chọn nhầm model Trả phí, hãy chuyển sang tab Miễn phí phía trên.";
        } else {
          if (!botMsg.content && res.text) botMsg.content = res.text;
          if (!botMsg.content) { botMsg.isError = true; botMsg.content = "(Đã dừng hoặc model chưa trả về nội dung)"; }
          stat.textContent = "Xong · " + (res.connName || activeConn.name) + " (" + (res.model || usedModel) + ")";
          if (onNotify && !botMsg.isError) onNotify("AI đã trả lời xong");
        }
        paintHistory();
        busy = false;
        sendBtn.textContent = "Gửi";
        sendBtn.className = "rb-r9-btn is-primary";
        inp.focus();
      }

      sendBtn.onclick = sendPrompt;
      inp.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendPrompt(); } };
      scrollBottom();
    }

    return { renderAi };
  };
})();
