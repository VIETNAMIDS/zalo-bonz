(() => {
  window.__rbInitCleanUi = function ({ addMessage, entries, onBack, getLang }) {
    let busy = false;
    const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");
    const fmtSize = (b) => {
      const n = Number(b) || 0;
      if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
      if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB";
      if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
      return n + " B";
    };
    const CATS = [
      ["images", "Ảnh riêng", "Hình ảnh & Thumbnail đã tải"],
      ["voice", "Voice riêng", "Tin nhắn thoại & audio Zalo"],
      ["link", "Link riêng", "Link preview & cache trang nhúng"],
      ["sticker", "Sticker riêng", "Bộ sticker & gợi ý nhãn dán"],
      ["cache", "Cache riêng", "Cache tạm, GPUCache & logs"],
    ];

    function attachFoot(card, onSubBack) {
      const w = document.createElement("div");
      w.className = "rb-back-row";
      w.style.gap = "8px";
      if (typeof onSubBack === "function") {
        const sb = document.createElement("button");
        sb.type = "button"; sb.className = "rb-back-btn";
        sb.textContent = "← Chọn Clean khác";
        sb.onclick = () => onSubBack();
        w.appendChild(sb);
      }
      if (typeof onBack === "function") {
        const mb = document.createElement("button");
        mb.type = "button"; mb.className = "rb-back-btn";
        mb.textContent = "← Quay trở về";
        mb.onclick = () => onBack();
        w.appendChild(mb);
      }
      card.appendChild(w);
    }

    function renderAdminBanner(card, admin, errText) {
      const box = document.createElement("div");
      box.className = "rb-cln-adm" + (admin ? " is-ok" : "");
      if (admin) {
        box.innerHTML = '<span>● Đang chạy quyền <b>Administrator</b> · Được phép Clean 100%</span>';
      } else {
        box.innerHTML = '<span>' + esc(errText || "⚠ Chưa có quyền Admin · Phải cấp quyền ruaxbonz Admin mới xóa được") + '</span><button type="button" class="rb-cln-uac">Cấp quyền Admin</button>';
        const btn = box.querySelector(".rb-cln-uac");
        if (btn) btn.onclick = async () => {
          btn.disabled = true; btn.textContent = "Đang mở UAC…";
          const r = await window.rbClean.relaunchAdmin();
          if (!r || !r.ok) { btn.disabled = false; btn.textContent = "Cấp quyền Admin"; }
        };
      }
      return box;
    }

    function renderProgBox() {
      const box = document.createElement("div");
      box.className = "rb-upd-prog-box";
      box.style.marginTop = "10px";
      box.innerHTML =
        '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-cstep>Đang chuẩn bị…</span></div><span class="rb-upd-pct" data-cpct>0%</span></div>' +
        '<div class="rb-upd-track"><div class="rb-upd-bar" data-cbar style="width:0%"></div></div>' +
        '<div style="font-size:11px;color:rgba(148,163,184,0.86);margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-cdet></div>';
      return box;
    }

    async function runWithProg(card, apiCall, doneCb) {
      if (busy) return;
      const api = window.rbClean;
      busy = true;
      const oldProg = card.querySelector("[data-prog-wrap]");
      if (oldProg) oldProg.remove();
      const prog = renderProgBox();
      prog.dataset.progWrap = "1";
      const foot = card.querySelector(".rb-back-row");
      if (foot) card.insertBefore(prog, foot); else card.appendChild(prog);
      const stEl = prog.querySelector("[data-cstep]");
      const pEl = prog.querySelector("[data-cpct]");
      const bEl = prog.querySelector("[data-cbar]");
      const dEl = prog.querySelector("[data-cdet]");
      const unsub = api.onProgress((info) => {
        if (!info) return;
        const pct = Math.max(0, Math.min(100, Number(info.pct) || 0));
        if (pEl) pEl.textContent = pct + "%";
        if (bEl) bEl.style.width = pct + "%";
        if (stEl && info.label) stEl.textContent = info.label;
        if (dEl) dEl.textContent = info.detail || "";
        entries.scrollTop = entries.scrollHeight;
      });
      try {
        const res = await apiCall();
        if (res && res.needAdmin) {
          prog.remove();
          const oldAdm = card.querySelector(".rb-cln-adm");
          const nb = renderAdminBanner(card, false, res.error);
          if (oldAdm) oldAdm.replaceWith(nb); else card.prepend(nb);
          return;
        }
        if (!res || !res.ok) {
          if (stEl) stEl.textContent = "Lỗi: " + (res && res.error ? res.error : "Không thể xóa");
          const sp = prog.querySelector(".rb-upd-spin");
          if (sp) sp.remove();
          return;
        }
        if (pEl) pEl.textContent = "100%";
        if (bEl) bEl.style.width = "100%";
        if (stEl) stEl.textContent = "Clean sạch 100% · Đã xóa " + (res.removed || 0) + " tệp (" + fmtSize(res.freed || 0) + ")";
        const sp = prog.querySelector(".rb-upd-spin");
        if (sp) sp.remove();
        if (doneCb) doneCb(res);
      } finally {
        try { unsub(); } catch {}
        busy = false;
        entries.scrollTop = entries.scrollHeight;
      }
    }

    function showScanning(card, title, stepText) {
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">' + esc(title) + '</span><span class="rb-upd-badge" data-new="1"><i></i>Đang quét…</span></div>' +
        '<div class="rb-upd-prog-box">' +
          '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step">' + esc(stepText) + '</span></div><span class="rb-upd-pct" data-spct>18%</span></div>' +
          '<div class="rb-upd-track"><div class="rb-upd-bar" data-sbar style="width:18%;transition:width .5s ease"></div></div>' +
        '</div>';
      attachFoot(card);
      entries.scrollTop = entries.scrollHeight;
      let p = 18;
      const iv = setInterval(() => {
        if (!card.isConnected || !card.querySelector("[data-sbar]")) { clearInterval(iv); return; }
        p = Math.min(92, p + Math.max(4, Math.round((92 - p) * 0.28)));
        const pe = card.querySelector("[data-spct]"); const be = card.querySelector("[data-sbar]");
        if (pe) pe.textContent = p + "%";
        if (be) be.style.width = p + "%";
      }, 180);
      return () => clearInterval(iv);
    }

    async function renderZaloView(card) {
      const api = window.rbClean;
      const stopScan = showScanning(card, "Clean dữ liệu Zalo", "Đang quét Ảnh, Voice, Link, Sticker & Cache…");
      const res = await api.scanZalo();
      stopScan();
      if (!res || !res.ok) {
        card.innerHTML += '<div class="rb-upd-ask">Lỗi quét: ' + esc(res && res.error) + '</div>';
        attachFoot(card, () => renderCleanMenu(card));
        return;
      }
      const selected = new Set(["images", "voice", "link", "sticker", "cache"]);
      let focusKey = "images";
      const sum = res.summary || {};

      const draw = () => {
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Clean dữ liệu Zalo</span><span class="rb-upd-badge" data-new="0"><i></i>Chọn lọc</span></div>';
        card.appendChild(renderAdminBanner(card, res.admin));
        const pills = document.createElement("div");
        pills.className = "rb-cln-pills";
        for (const [k, name] of CATS) {
          const st = sum[k] || { count: 0, bytes: 0 };
          const b = document.createElement("button");
          b.type = "button";
          b.className = "rb-cln-pill" + (selected.has(k) ? " on" : "");
          b.innerHTML = '<b>' + (selected.has(k) ? "✓ " : "○ ") + name + '</b><span>' + st.count + ' tệp · ' + fmtSize(st.bytes) + '</span>';
          b.onclick = () => {
            focusKey = k;
            if (selected.has(k)) selected.delete(k); else selected.add(k);
            draw();
          };
          pills.appendChild(b);
        }
        card.appendChild(pills);

        const prev = document.createElement("div");
        prev.className = "rb-cln-preview";
        const cur = sum[focusKey] || { items: [], dirs: [] };
        const label = (CATS.find((x) => x[0] === focusKey) || [])[1] || focusKey;
        if (cur.items && cur.items.length) {
          prev.innerHTML = '<b>Liệt kê ' + esc(label) + ' (' + cur.count + ' tệp · ' + fmtSize(cur.bytes) + '):</b><br>' +
            cur.items.map((it) => '• ' + esc(it.name) + ' <span style="opacity:.65">(' + fmtSize(it.size) + ')</span>').join("<br>");
        } else {
          prev.innerHTML = '<b>' + esc(label) + ':</b> Hiện đang sạch (0 tệp).';
        }
        card.appendChild(prev);

        const acts = document.createElement("div");
        acts.className = "rb-cln-actions";
        const delSel = document.createElement("button");
        delSel.type = "button"; delSel.className = "rb-cln-go-del";
        delSel.textContent = "Xóa mục đã chọn (" + selected.size + ")";
        delSel.onclick = () => runWithProg(card, () => api.cleanZalo([...selected]), async () => {
          const fresh = await api.scanZalo();
          if (fresh && fresh.ok) Object.assign(sum, fresh.summary);
          pills.querySelectorAll(".rb-cln-pill").forEach((pb, i) => {
            const [k] = CATS[i]; const st = sum[k] || { count: 0, bytes: 0 };
            const sp = pb.querySelector("span"); if (sp) sp.textContent = st.count + " tệp · " + fmtSize(st.bytes);
          });
          prev.innerHTML = '<b>Đã dọn sạch 100% các mục đã chọn!</b>';
        });
        const delAll = document.createElement("button");
        delAll.type = "button"; delAll.className = "rb-cln-go-all";
        delAll.textContent = "Xóa tất cả 100%";
        delAll.onclick = () => runWithProg(card, () => api.cleanZalo(CATS.map((x) => x[0])), async () => {
          const fresh = await api.scanZalo();
          if (fresh && fresh.ok) Object.assign(sum, fresh.summary);
          pills.querySelectorAll(".rb-cln-pill").forEach((pb, i) => {
            const [k] = CATS[i]; const st = sum[k] || { count: 0, bytes: 0 };
            const sp = pb.querySelector("span"); if (sp) sp.textContent = st.count + " tệp · " + fmtSize(st.bytes);
          });
          prev.innerHTML = '<b>Toàn bộ 5 mục Zalo đã sạch 100%!</b>';
        });
        acts.appendChild(delSel); acts.appendChild(delAll);
        card.appendChild(acts);
        attachFoot(card, () => renderCleanMenu(card));
        entries.scrollTop = entries.scrollHeight;
      };
      draw();
    }

    async function renderAppsView(card) {
      const api = window.rbClean;
      const stopScan = showScanning(card, "All App trên PC", "Đang quét toàn bộ phần mềm đã cài trên Windows…");
      const res = await api.listApps();
      stopScan();
      if (!res || !res.ok) {
        card.innerHTML += '<div class="rb-upd-ask">Lỗi đọc App: ' + esc(res && res.error) + '</div>';
        attachFoot(card, () => renderCleanMenu(card));
        return;
      }
      let allApps = res.apps || [];
      let query = "";
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">All App trên PC (' + allApps.length + ' app)</span><span class="rb-upd-badge" data-new="0"><i></i>Gỡ sạch</span></div>';
      card.appendChild(renderAdminBanner(card, res.admin));

      const search = document.createElement("input");
      search.type = "text"; search.className = "rb-cln-search";
      search.placeholder = "Tìm nhanh tên phần mềm trên PC…";
      card.appendChild(search);

      const listBox = document.createElement("div");
      listBox.className = "rb-cln-apps";
      card.appendChild(listBox);

      const drawList = () => {
        const q = query.trim().toLowerCase();
        const filtered = q ? allApps.filter((a) => String(a.name || "").toLowerCase().includes(q) || String(a.pub || "").toLowerCase().includes(q)) : allApps;
        listBox.replaceChildren();
        if (!filtered.length) {
          listBox.innerHTML = '<div class="rb-upd-ask">Không tìm thấy ứng dụng phù hợp.</div>';
          return;
        }
        filtered.slice(0, 120).forEach((app) => {
          const row = document.createElement("div");
          row.className = "rb-cln-app";
          const meta = [app.pub, app.ver ? "v" + app.ver : "", app.sizeMb > 0 ? app.sizeMb + " MB" : ""].filter(Boolean).join(" · ");
          row.innerHTML = '<div class="rb-cln-app-info"><b>' + esc(app.name) + '</b><span>' + esc(meta || "Ứng dụng Windows") + '</span></div>';
          const del = document.createElement("button");
          del.type = "button"; del.className = "rb-cln-del-sm";
          del.textContent = "Xóa";
          del.onclick = () => {
            if (busy) return;
            if (res.admin && del.dataset.confirm !== "1") {
              del.dataset.confirm = "1"; del.textContent = "Xác nhận?";
              setTimeout(() => { if (del.isConnected) { del.dataset.confirm = ""; del.textContent = "Xóa"; } }, 3500);
              return;
            }
            del.dataset.confirm = ""; del.textContent = "Xóa";
            runWithProg(card, () => api.uninstallApp(app), () => {
              allApps = allApps.filter((x) => x !== app);
              drawList();
            });
          };
          row.appendChild(del);
          listBox.appendChild(row);
        });
      };
      search.oninput = () => { query = search.value; drawList(); };
      drawList();
      attachFoot(card, () => renderCleanMenu(card));
      entries.scrollTop = entries.scrollHeight;
    }

    async function renderDeepView(card) {
      const api = window.rbClean;
      const stopScan = showScanning(card, "Auto Clean Sạch 100%", "Đang quét quyền Admin & dung lượng rác hệ thống…");
      const admRes = await api.isAdmin();
      stopScan();
      const admin = !!(admRes && admRes.admin);
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Auto Clean Sạch 100%</span><span class="rb-upd-badge" data-new="1"><i></i>Dọn sâu</span></div>';
      card.appendChild(renderAdminBanner(card, admin));
      const ask = document.createElement("div");
      ask.className = "rb-upd-ask";
      ask.textContent = "Tự động quét & dọn sạch 100% toàn bộ Ảnh/Voice/Link/Sticker/Cache Zalo, Windows Temp, CrashDumps, Prefetch & Thùng rác.";
      card.appendChild(ask);
      const acts = document.createElement("div");
      acts.className = "rb-cln-actions";
      const go = document.createElement("button");
      go.type = "button"; go.className = "rb-cln-go-del";
      go.textContent = "Bắt đầu Auto Clean Sạch 100%";
      go.onclick = () => runWithProg(card, () => api.deepClean());
      acts.appendChild(go);
      card.appendChild(acts);
      attachFoot(card, () => renderCleanMenu(card));
      entries.scrollTop = entries.scrollHeight;
    }

    async function renderCleanMenu(existingCard) {
      const api = window.rbClean;
      let card = existingCard;
      if (!card) {
        const b = addMessage("");
        card = document.createElement("div");
        card.className = "rb-cln-card";
        b.replaceChildren(card);
      }
      if (!api || typeof api.isAdmin !== "function") {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối rbClean. Hãy khởi động lại Zalo.</div>';
        attachFoot(card);
        return;
      }
      const stopScan = showScanning(card, "ruaxbonz · Clean List", "Đang quét quyền Admin & chuẩn bị Clean List…");
      const admRes = await api.isAdmin().catch(() => ({ admin: false }));
      stopScan();
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">ruaxbonz · Clean List (3 Lựa chọn)</span><span class="rb-upd-badge" data-new="0"><i></i>System Clean</span></div>';
      card.appendChild(renderAdminBanner(card, !!(admRes && admRes.admin)));

      const list = document.createElement("div");
      list.className = "rb-cln-list";
      const opts = [
        ["1. Liệt kê & Clean Zalo riêng từng mục", "Ảnh · Voice · Link · Sticker · Cache (xem chi tiết & xóa riêng)", () => renderZaloView(card)],
        ["2. Liệt kê All App trên PC & Xóa kế bên", "Hiển thị toàn bộ phần mềm Windows + nút Xóa sạch tàn dư", () => renderAppsView(card)],
        ["3. Auto Clean Sạch 100%", "Tự động làm sạch toàn diện Zalo + rác Windows + Thùng rác", () => renderDeepView(card)],
      ];
      for (const [t, s, fn] of opts) {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "rb-cln-opt";
        btn.innerHTML = '<div><strong>' + t + '</strong><small>' + s + '</small></div><span>›</span>';
        btn.onclick = fn;
        list.appendChild(btn);
      }
      card.appendChild(list);
      attachFoot(card);
      entries.scrollTop = entries.scrollHeight;
    }

    return { renderCleanMenu };
  };
})();
