(() => {
  if (typeof window === "undefined") return;

  window.__rbInitResourcesUi = function ({ addMessage, entries, onBack, onOpenAi, onNotify }) {
    const api = window.rbResources;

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

      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Trung tâm Tài nguyên (/tainguyen)</span><span class="rb-r9-pill">Đang kiểm tra…</span></div>';
      const st = await api.status().catch((e) => ({ ok: false, error: String(e) }));
      renderContent(card, st);
      scrollBottom();
    }

    function renderContent(card, st) {
      const installed = !!(st && st.installed && st.activated);
      const running = !!(st && st.running);
      const accCount = st && Array.isArray(st.accounts) ? st.accounts.length : 0;
      const ver = (st && st.engineVersion) ? ("v" + st.engineVersion) : "";
      const pillCls = running ? "is-on" : (installed ? "" : "is-warn");
      const pillTxt = running ? ("Đang chạy ngầm · :" + (st.port || 20128)) : (installed ? "Đã tạm dừng" : "Chưa kích hoạt");

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<span class="rb-upd-title">Tài nguyên · ruaxbonz</span>' +
          '<span class="rb-r9-pill ' + pillCls + '">' + pillTxt + '</span>' +
        '</div>' +
        '<div class="rb-r9-box">' +
          '<div class="rb-r9-row" style="margin-bottom:6px">' +
            '<div>' +
              '<div class="rb-r9-lbl">9Router × Trợ lý AI riêng ' + ver + '</div>' +
              '<div class="rb-r9-muted">' +
                (installed
                  ? ('Đang quản lý <b>' + accCount + '</b> tài khoản AI · Endpoint <code>' + (st.baseUrl || "http://127.0.0.1:20128/v1") + '</code>')
                  : 'Mặc định tắt hoàn toàn để nhẹ RAM. Bấm <b>Kích hoạt</b> để tải gói 9Router về máy và chạy ngầm phục vụ lệnh <code>/ai</code> cùng API cục bộ.') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rb-r9-stat" data-stat></div>' +
          '<div class="rb-r9-prog" data-progwrap style="display:none"><i data-progbar></i></div>' +
          '<div class="rb-r9-row" data-acts style="flex-wrap:wrap;justify-content:flex-start;margin-top:8px"></div>' +
        '</div>';

      const acts = card.querySelector("[data-acts]");
      const stat = card.querySelector("[data-stat]");
      const progWrap = card.querySelector("[data-progwrap]");
      const progBar = card.querySelector("[data-progbar]");
      const setStat = (msg) => { stat.textContent = msg || ""; };

      const makeBtn = (txt, cls, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "rb-r9-btn" + (cls ? " " + cls : "");
        b.textContent = txt;
        b.onclick = () => fn(b);
        acts.appendChild(b);
        return b;
      };

      if (!installed) {
        makeBtn("Kích hoạt & Tải 9Router", "is-primary", async (btn) => {
          btn.disabled = true;
          progWrap.style.display = "block";
          const off = api.onProgress((p) => {
            if (p && typeof p.pct === "number") progBar.style.width = p.pct + "%";
            if (p && p.msg) setStat(p.msg);
          });
          const res = await api.activate().catch((e) => ({ ok: false, error: String(e) }));
          off();
          if (!res || !res.ok) {
            btn.disabled = false;
            setStat("Lỗi kích hoạt: " + (res && res.error ? res.error : "Không rõ"));
            return;
          }
          if (onNotify) onNotify("Đã tải và kích hoạt chạy ngầm 9Router");
          renderContent(card, res);
        });
      } else {
        makeBtn("Mở Chat AI (/ai)", "is-primary", () => {
          if (typeof onOpenAi === "function") onOpenAi(card);
        });
        makeBtn("Cấu hình 9Router (Login & API)", "", () => {
          if (window.__rbOpenR9Panel) {
            window.__rbOpenR9Panel({
              card,
              api,
              state: st,
              onOpenAi: () => onOpenAi && onOpenAi(card),
              onBack: () => renderTainguyen(card)
            });
          }
        });
        makeBtn(running ? "Tạm dừng ngầm" : "Bật chạy ngầm", "", async (btn) => {
          btn.disabled = true;
          const res = await (running ? api.stop() : api.start()).catch((e) => ({ ok: false, error: String(e) }));
          if (res && res.ok) renderContent(card, res);
          else { btn.disabled = false; setStat(res && res.error ? res.error : "Không đổi được trạng thái"); }
        });
        makeBtn("Cập nhật 9Router", "", async (btn) => {
          btn.disabled = true;
          progWrap.style.display = "block";
          const off = api.onProgress((p) => {
            if (p && typeof p.pct === "number") progBar.style.width = p.pct + "%";
            if (p && p.msg) setStat(p.msg);
          });
          const res = await api.update().catch((e) => ({ ok: false, error: String(e) }));
          off();
          if (res && res.ok) renderContent(card, res);
          else { btn.disabled = false; setStat("Lỗi cập nhật: " + (res && res.error ? res.error : "")); }
        });
        makeBtn("Gỡ 9Router", "is-danger", async (btn) => {
          btn.disabled = true;
          const res = await api.uninstall({ wipeDb: false }).catch((e) => ({ ok: false, error: String(e) }));
          if (res && res.ok) renderContent(card, res);
          else { btn.disabled = false; setStat("Lỗi gỡ: " + (res && res.error ? res.error : "")); }
        });
      }

      addFoot(card);
    }

    return { renderTainguyen };
  };
})();
