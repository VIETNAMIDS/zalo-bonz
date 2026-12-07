(() => {
  if (typeof window === "undefined") return;

  window.__rbInitResourcesUi = function ({ addMessage, entries, onBack, onOpenAi, onNotify }) {
    const api = window.rbResources;

    function scrollBottom() {
      if (entries) entries.scrollTop = entries.scrollHeight;
    }

    function icon(key, size) {
      return window.__rbModelIcon ? window.__rbModelIcon(key, size) : "";
    }

    async function renderTainguyen(existingCard) {
      const card = existingCard || (() => {
        const b = addMessage("");
        const c = document.createElement("div");
        c.className = "rb-cln-card rb-r9c-wide";
        b.replaceChildren(c);
        return c;
      })();

      if (!api) {
        card.innerHTML = '<div class="rb-upd-ask">Chưa có cầu nối rbResources. Hãy khởi động lại Zalo.</div><div class="rb-back-row"><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';
        card.querySelector("[data-back]").onclick = () => onBack && onBack();
        return;
      }

      card.classList.add("rb-r9c-wide");
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Tài nguyên AI</span><span class="rb-r9-pill">Đang tải…</span></div>';
      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      if (st && st.icons && window.__rbSyncIcons) window.__rbSyncIcons(st.icons);

      if (st && st.installed && st.activated) {
        if (window.__rbOpenR9Dash) {
          window.__rbOpenR9Dash({ card, entries, api, state: st, onBackMenu: onBack, onOpenAi: () => onOpenAi && onOpenAi(card), onNotify, onRefreshRes: () => renderTainguyen(card) });
        }
        return;
      }

      const installHint = st && st.installDir ? st.installDir : "thư mục cài đặt Zalo";
      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' + icon("ai-hub", 32) + '<span class="rb-upd-title">Tài nguyên AI</span></div>' +
          '<span class="rb-r9-pill is-warn">' + (st && st.needUpdate ? "Cần cập nhật" : "Chưa kích hoạt") + '</span>' +
        '</div>' +
        '<div class="rb-r9-box rb-r9-col">' +
          '<div class="rb-r9-lbl">Kết nối xKiro · 9Router · API chính hãng (Gemini, ChatGPT, Claude)</div>' +
          '<div class="rb-r9-muted">Không mở cổng xung đột với 9Router ngoài. Bấm <b>Kích hoạt</b> để tải thư mục <code>model/</code> &amp; <code>iconapp/</code> vào <code>' + installHint + '</code>, sau đó gắn nền tảng hoặc API Key của bạn để dùng ngay trong <code>/ai</code>.</div>' +
          '<div class="rb-r9-stat" data-stat style="margin:0"></div>' +
          '<div class="rb-r9-prog" data-pw style="display:none"><i data-pb></i></div>' +
          '<div style="display:flex;gap:8px;margin-top:2px">' +
            '<button type="button" class="rb-r9-btn is-primary" data-act>' + (st && st.needUpdate ? "Cập nhật lên Connector mới" : "Kích hoạt & Tải bộ kết nối") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-back-row"><button type="button" class="rb-back-btn" data-back>← Quay trở về</button></div>';

      const stat = card.querySelector("[data-stat]");
      const pw = card.querySelector("[data-pw]");
      const pb = card.querySelector("[data-pb]");
      card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); onBack && onBack(); };
      card.querySelector("[data-act]").onclick = async (ev) => {
        ev.target.disabled = true;
        pw.style.display = "block";
        const off = api.onProgress((p) => {
          if (p && typeof p.pct === "number") pb.style.width = p.pct + "%";
          if (p && p.msg) stat.textContent = p.msg;
        });
        const res = await api.activate().catch((e) => ({ ok: false, error: String(e) }));
        off();
        if (!res || !res.ok) {
          ev.target.disabled = false;
          stat.textContent = "Lỗi tải: " + (res && res.error ? res.error : "Không rõ");
          return;
        }
        if (res.icons && window.__rbSyncIcons) window.__rbSyncIcons(res.icons);
        if (onNotify) onNotify("Đã tải xKiro / 9Router / API Connector");
        if (window.__rbOpenR9Dash) {
          window.__rbOpenR9Dash({ card, entries, api, state: res, onBackMenu: onBack, onOpenAi: () => onOpenAi && onOpenAi(card), onNotify, onRefreshRes: () => renderTainguyen(card) });
        }
      };
      scrollBottom();
    }

    return { renderTainguyen };
  };
})();
