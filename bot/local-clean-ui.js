(() => {
  window.__rbInitCleanUi = function ({ addMessage, entries, onBack, getLang, onNotify }) {
    let busy = false;
    const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const fmtSize = (b) => {
      const n = Number(b) || 0;
      if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
      if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB";
      if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
      return n + " B";
    };
    const CATS = [
      ["images", "Hình ảnh", "Hình ảnh & Thumbnail đã tải", '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>'],
      ["voice", "Tin nhắn thoại", "Âm thanh & tệp voice Zalo", '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/></svg>'],
      ["link", "Liên kết", "Xem trước & cache trang nhúng", '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l2.5-2.5a5 5 0 0 0-7-7L11.5 5.5"/><path d="M14 11a5 5 0 0 0-7.5-.5L4 13a5 5 0 0 0 7 7l1.5-1.5"/></svg>'],
      ["sticker", "Sticker", "Bộ nhãn dán & gói biểu cảm", '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>'],
      ["cache", "Bộ nhớ đệm", "Cache tạm, GPUCache & nhật ký", '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z"/></svg>'],
    ];

    const diskSvg = (dp, uid) => {
      const led = dp >= 80 ? "#f59e0b" : "#30d158";
      return '<svg viewBox="0 0 36 36"><defs><linearGradient id="rbClDT' + uid + '" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient><linearGradient id="rbClDF' + uid + '" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><path d="M7.5 6.5Q8 4.5 10.5 4.5H25.5Q28 4.5 28.5 6.5L32.4 22.8Q32.7 24.2 31 24.2H5Q3.3 24.2 3.6 22.8Z" fill="url(#rbClDT' + uid + ')" stroke="rgba(255,255,255,0.6)" stroke-width="0.6"/><rect x="3.5" y="22.4" width="29" height="8.2" rx="2.5" fill="url(#rbClDF' + uid + ')"/><rect x="6.5" y="26.1" width="15" height="1.4" rx="0.7" fill="#0f172a" opacity="0.7"/><circle cx="28" cy="26.8" r="1.4" fill="' + led + '"/></svg>';
    };
    const clearDoneNotes = () => document.querySelectorAll("[data-rb-done-note]").forEach((el) => (el.closest(".rb-local-msg") || el).remove());
    const findAppDrive = (app, drives) => {
      if (!Array.isArray(drives) || !drives.length) return null;
      const raw = [app && app.loc, app && app.icon, app && app.uninst].find((s) => /([A-Za-z]):[\\/]/.test(String(s || "")));
      const m = raw && String(raw).match(/([A-Za-z]):[\\/]/);
      const id = m ? (m[1].toUpperCase() + ":") : "C:";
      return drives.find((d) => String(d.id || "").toUpperCase() === id) || drives[0];
    };

    function attachFoot(card, onSubBack) {
      const w = document.createElement("div");
      w.className = "rb-back-row";
      w.style.gap = "8px";
      if (typeof onSubBack === "function") {
        const sb = document.createElement("button");
        sb.type = "button"; sb.className = "rb-back-btn";
        sb.textContent = "← Chọn Clean khác";
        sb.onclick = () => { clearDoneNotes(); onSubBack(); };
        w.appendChild(sb);
      }
      if (typeof onBack === "function") {
        const mb = document.createElement("button");
        mb.type = "button"; mb.className = "rb-back-btn";
        mb.textContent = "← Quay trở về";
        mb.onclick = () => { clearDoneNotes(); onBack(); };
        w.appendChild(mb);
      }
      card.appendChild(w);
    }

    function renderAdminBanner(card, admin, errText) {
      if (admin && !errText) {
        const empty = document.createElement("div");
        empty.style.display = "none";
        return empty;
      }
      const box = document.createElement("div");
      box.className = "rb-cln-adm" + (admin ? " is-ok" : "");
      if (admin) {
        box.innerHTML = '<span>' + esc(errText) + '</span>';
      } else {
        box.innerHTML = '<span>' + esc(errText || "Cần quyền Administrator để dọn hệ thống & chuyển ổ ứng dụng.") + '</span><button type="button" class="rb-cln-uac">Cấp quyền</button>';
        const btn = box.querySelector(".rb-cln-uac");
        if (btn) btn.onclick = async () => {
          btn.disabled = true; btn.textContent = "Đang mở UAC…";
          const r = await window.rbClean.relaunchAdmin();
          if (!r || !r.ok) { btn.disabled = false; btn.textContent = "Cấp quyền"; }
        };
      }
      return box;
    }

    function renderProgBox() {
      const box = document.createElement("div");
      box.className = "rb-upd-prog-box rb-cln-prog-card";
      box.innerHTML =
        '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px;min-width:0"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-cstep>Đang khởi tạo…</span></div><span class="rb-upd-pct" data-cpct>0%</span></div>' +
        '<div class="rb-upd-track"><div class="rb-upd-bar" data-cbar style="width:0%"></div></div>' +
        '<div style="font-size:11px;color:#93c5fd;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-cdet></div>' +
        '<div class="rb-upd-log" data-clog style="max-height:115px;margin-top:6px"></div>';
      return box;
    }

    async function runWithProg(card, apiCall, doneCb, okMetaFn) {
      if (busy) return;
      const api = window.rbClean;
      busy = true;
      const t0 = Date.now();
      const oldProg = card.querySelector("[data-prog-wrap]");
      if (oldProg) oldProg.remove();
      const prog = renderProgBox();
      prog.dataset.progWrap = "1";
      const slot = card.querySelector("[data-prog-slot]");
      const foot = card.querySelector(".rb-back-row");
      if (slot) slot.replaceChildren(prog);
      else if (foot) card.insertBefore(prog, foot);
      else card.appendChild(prog);
      const stEl = prog.querySelector("[data-cstep]");
      const pEl = prog.querySelector("[data-cpct]");
      const bEl = prog.querySelector("[data-cbar]");
      const dEl = prog.querySelector("[data-cdet]");
      const logEl = prog.querySelector("[data-clog]");
      const addLog = (msg, det) => {
        if (!logEl || !msg) return;
        const sec = Math.max(0, Math.floor((Date.now() - t0) / 1000));
        const ts = String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
        const r = document.createElement("div");
        const cleanDet = String(det || "").replace(/^HKEY_CURRENT_USER\\/i, "HKCU\\").replace(/^HKEY_LOCAL_MACHINE\\/i, "HKLM\\");
        r.innerHTML = "<b>[" + ts + "]</b> " + esc(msg) + (cleanDet ? ' <span style="color:#7dd3fc;opacity:.92">' + esc(cleanDet) + "</span>" : "");
        logEl.appendChild(r);
        logEl.scrollTop = logEl.scrollHeight;
      };
      addLog("Bắt đầu quét & làm sạch…");
      const unsub = api.onProgress((info) => {
        if (!info) return;
        const pct = Math.max(0, Math.min(100, Number(info.pct) || 0));
        if (pEl) pEl.textContent = pct + "%";
        if (bEl) bEl.style.width = pct + "%";
        if (stEl && info.label) stEl.textContent = info.label;
        if (dEl) dEl.textContent = info.detail ? info.detail : "";
        addLog(info.label, info.detail);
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
        const sp = prog.querySelector(".rb-upd-spin");
        if (sp) sp.remove();
        if (!res || !res.ok) {
          if (stEl) stEl.textContent = "Lỗi: " + (res && res.error ? res.error : "Không thể xóa");
          addLog("Lỗi: " + (res && res.error ? res.error : "Không thể xóa"));
          return;
        }
        const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
        const totalBytes = (Number(res.freed) || 0) + (Number(res.appBytes) || 0);
        const meta = okMetaFn ? okMetaFn(res) : {};
        const title = meta.title || (res.removed > 0 ? "Đã xóa thành công" : "Hệ thống đã sạch");
        if (pEl) pEl.textContent = "100%";
        if (bEl) bEl.style.width = "100%";
        if (stEl) stEl.textContent = "Đã xóa thành công (" + elapsedSec + "s)";
        if (dEl) dEl.textContent = "";
        addLog("Hoàn tất · Giải phóng " + fmtSize(totalBytes) + " trong " + elapsedSec + "s");
        if (typeof onNotify === "function") onNotify("Đã xóa thành công · Giải phóng " + fmtSize(totalBytes));
        if (doneCb) doneCb(res);
        const drvRes = window.rbMove && typeof window.rbMove.getDrives === "function" ? await window.rbMove.getDrives().catch(() => null) : null;
        const drv = findAppDrive(meta.app, drvRes && drvRes.ok ? drvRes.drives : []);
        const dp = drv ? Math.max(2, Math.min(100, Number(drv.pct) || 40)) : 40;
        const uid = "dn" + Date.now();
        const drvText = drv ? (drv.id + (drv.label ? (" (" + drv.label + ")") : "") + " · Trống " + drv.freeGb + " / " + (drv.totalGb || drv.freeGb) + " GB") : "Ổ hệ thống";
        const avtHtml = meta.icon
          ? '<img src="' + esc(meta.icon) + '" alt="">'
          : (meta.mono ? esc(meta.mono) : '<svg width="17" height="17" fill="none" stroke="#34d399" stroke-width="2.2" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>');
        const appInfoText = meta.app
          ? [meta.app.pub, meta.app.ver ? ("v" + meta.app.ver) : "", meta.app.loc].filter(Boolean).join(" · ") || "Ứng dụng Windows"
          : (meta.sub || "Bộ nhớ đệm & tệp tạm");
        setTimeout(() => {
          if (prog.isConnected) prog.remove();
          const noteCard = document.createElement("div");
          noteCard.className = "rb-cln-done-card";
          noteCard.dataset.rbDoneNote = "1";
          noteCard.innerHTML =
            '<div class="rb-cln-done-hdr">' +
              '<div class="rb-cln-done-avt">' + avtHtml + '</div>' +
              '<div class="rb-cln-done-meta"><b>' + esc(title) + '</b><small>' + esc(meta.sub || (meta.app ? "Đã gỡ cài đặt & dọn sạch dữ liệu" : "Đã xóa thành công")) + '</small></div>' +
              '<span class="rb-upd-badge" data-new="0"><i></i>' + elapsedSec + 's</span>' +
            '</div>' +
            '<div class="rb-cln-mv-paths">' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Trạng thái</span><span class="rb-mv-v"><span class="rb-mv-dot"></span>Đã xóa thành công</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Giải phóng</span><span class="rb-mv-v">' + esc(fmtSize(totalBytes)) + (res.removed > 0 ? (' · ' + res.removed + ' tệp') : '') + '</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">' + (meta.app ? "Thông tin app" : "Phạm vi") + '</span><span class="rb-mv-v">' + esc(appInfoText) + '</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Ổ đĩa</span><span class="rb-mv-v"><span class="rb-cln-done-disk"><span class="rb-mv-disk">' + diskSvg(dp, uid) + '</span><span>' + esc(drvText) + '</span></span></span></div>' +
            '</div>';
          const b = addMessage("");
          b.replaceChildren(noteCard);
          entries.scrollTop = entries.scrollHeight;
        }, 550);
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
      const stopScan = showScanning(card, "Dọn dữ liệu Zalo", "Đang quét Hình ảnh, Tin nhắn thoại, Liên kết, Sticker & Cache…");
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
        const totalSz = CATS.reduce((s, [k]) => s + ((sum[k] && sum[k].bytes) || 0), 0);
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Dọn dữ liệu Zalo</span><span class="rb-upd-badge" data-new="0"><i></i>' + fmtSize(totalSz) + '</span></div>';
        card.appendChild(renderAdminBanner(card, res.admin));
        const zlist = document.createElement("div");
        zlist.className = "rb-cln-zlist";
        const chkSvg = '<svg width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>';
        for (const [k, name, _desc, icoSvg] of CATS) {
          const st = sum[k] || { count: 0, bytes: 0 };
          const isOn = selected.has(k);
          const row = document.createElement("div");
          row.className = "rb-cln-zrow" + (focusKey === k ? " focus" : "");
          row.innerHTML =
            '<span class="rb-cln-chk' + (isOn ? " on" : "") + '" role="checkbox" aria-checked="' + isOn + '">' + (isOn ? chkSvg : "") + '</span>' +
            '<span class="rb-cln-zico">' + icoSvg + '</span>' +
            '<span class="rb-cln-zlbl">' + esc(name) + '</span>' +
            '<span class="rb-cln-zmeta">' + st.count + ' tệp · ' + fmtSize(st.bytes) + '</span>';
          row.querySelector(".rb-cln-chk").onclick = (e) => {
            e.stopPropagation();
            if (selected.has(k)) selected.delete(k); else selected.add(k);
            focusKey = k; draw();
          };
          row.onclick = () => { focusKey = k; draw(); };
          zlist.appendChild(row);
        }
        card.appendChild(zlist);

        const prev = document.createElement("div");
        prev.className = "rb-cln-preview";
        const cur = sum[focusKey] || { items: [], dirs: [] };
        const label = (CATS.find((x) => x[0] === focusKey) || [])[1] || focusKey;
        if (cur.items && cur.items.length) {
          prev.innerHTML = '<b>' + esc(label) + ' (' + cur.count + ' tệp · ' + fmtSize(cur.bytes) + ')</b><br>' +
            cur.items.map((it) => '• ' + esc(it.name) + ' <span style="opacity:.65">(' + fmtSize(it.size) + ')</span>').join("<br>");
        } else {
          prev.innerHTML = '<b>' + esc(label) + ':</b> Không có tệp dư thừa.';
        }
        card.appendChild(prev);

        const acts = document.createElement("div");
        acts.className = "rb-cln-actions";
        const delSel = document.createElement("button");
        delSel.type = "button"; delSel.className = "rb-cln-go-del";
        delSel.textContent = "Dọn mục đã chọn (" + selected.size + ")";
        delSel.onclick = () => runWithProg(card, () => api.cleanZalo([...selected]), async () => {
          const fresh = await api.scanZalo();
          if (fresh && fresh.ok) Object.assign(sum, fresh.summary);
          draw();
        }, () => ({ title: "Đã xóa thành công dữ liệu Zalo", sub: selected.size + " danh mục đã dọn sạch" }));
        const delAll = document.createElement("button");
        delAll.type = "button"; delAll.className = "rb-cln-go-all";
        delAll.textContent = "Dọn tất cả";
        delAll.onclick = () => runWithProg(card, () => api.cleanZalo(CATS.map((x) => x[0])), async () => {
          const fresh = await api.scanZalo();
          if (fresh && fresh.ok) Object.assign(sum, fresh.summary);
          draw();
        }, () => ({ title: "Đã xóa thành công toàn bộ dữ liệu Zalo", sub: "Hình ảnh, Voice, Liên kết, Sticker & Cache" }));
        acts.appendChild(delSel); acts.appendChild(delAll);
        card.appendChild(acts);
        attachFoot(card, () => renderCleanMenu(card));
        entries.scrollTop = entries.scrollHeight;
      };
      draw();
    }

    async function renderAppsView(card) {
      const api = window.rbClean;
      const stopScan = showScanning(card, "Quản lý ứng dụng", "Đang quét danh sách phần mềm trên Windows…");
      const res = await api.listApps();
      stopScan();
      if (!res || !res.ok) {
        card.innerHTML += '<div class="rb-upd-ask">Lỗi đọc App: ' + esc(res && res.error) + '</div>';
        attachFoot(card, () => renderCleanMenu(card));
        return;
      }
      let allApps = res.apps || [];
      let query = "";
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Ứng dụng trên máy (' + allApps.length + ')</span><span class="rb-upd-badge" data-new="0"><i></i>Gỡ sạch</span></div>';
      card.appendChild(renderAdminBanner(card, res.admin));

      const titleEl = card.querySelector(".rb-upd-title");
      const search = document.createElement("input");
      search.type = "text"; search.className = "rb-cln-search";
      search.placeholder = "Tìm nhanh tên phần mềm…";
      card.appendChild(search);

      const progSlot = document.createElement("div");
      progSlot.dataset.progSlot = "1";
      card.appendChild(progSlot);

      const listBox = document.createElement("div");
      listBox.className = "rb-cln-apps";
      card.appendChild(listBox);

      const iconMap = {};
      for (const a of allApps) if (a.iconData) iconMap[a.name] = a.iconData;
      const mono = (s) => String(s || "AP").replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "AP";

      const hydrateIcons = async (rows) => {
        if (typeof api.getIcons !== "function") return;
        const missing = rows.filter((a) => iconMap[a.name] === undefined);
        const batches = missing.length > 10 ? [missing.slice(0, 10), missing.slice(10)] : [missing];
        for (const chunk of batches) {
          if (!chunk.length || !listBox.isConnected) return;
          const r = await api.getIcons(chunk.map((a) => ({ name: a.name, icon: a.icon, uninst: a.uninst }))).catch(() => null);
          if (r && r.ok && r.icons) {
            for (const a of chunk) iconMap[a.name] = r.icons[a.name] || "";
            listBox.querySelectorAll("[data-app-ico]").forEach((box) => {
              const src = iconMap[box.dataset.appIco];
              if (src && !box.querySelector("img")) {
                const img = document.createElement("img");
                img.src = src; img.alt = "";
                img.style.cssText = "position:absolute;inset:2px;width:30px;height:30px;border-radius:7px;object-fit:contain";
                box.appendChild(img);
              }
            });
          }
        }
      };

      const drawList = () => {
        const q = query.trim().toLowerCase();
        const filtered = q ? allApps.filter((a) => String(a.name || "").toLowerCase().includes(q) || String(a.pub || "").toLowerCase().includes(q)) : allApps;
        if (titleEl) titleEl.textContent = "Ứng dụng trên máy (" + allApps.length + ")";
        listBox.replaceChildren();
        if (!filtered.length) {
          listBox.innerHTML = '<div class="rb-upd-ask">Không tìm thấy ứng dụng phù hợp.</div>';
          return;
        }
        const shown = filtered.slice(0, 120);
        shown.forEach((app) => {
          const row = document.createElement("div");
          row.className = "rb-cln-app";
          const ico = document.createElement("div");
          ico.className = "rb-cln-app-ico";
          ico.dataset.appIco = app.name;
          ico.style.cssText = "width:34px;min-width:34px;height:34px;flex:0 0 34px;border-radius:8px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;font-size:11px;font-weight:700;color:#cbd5e1;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.10)";
          ico.textContent = mono(app.name);
          if (iconMap[app.name]) {
            const img = document.createElement("img");
            img.src = iconMap[app.name]; img.alt = "";
            img.style.cssText = "position:absolute;inset:2px;width:30px;height:30px;border-radius:7px;object-fit:contain";
            ico.appendChild(img);
          }
          row.appendChild(ico);

          const info = document.createElement("div");
          info.className = "rb-cln-app-info";
          const meta = [app.pub, app.ver ? "v" + app.ver : "", app.sizeMb > 0 ? app.sizeMb + " MB" : ""].filter(Boolean).join(" · ");
          info.innerHTML = '<b>' + esc(app.name) + '</b><span>' + esc(meta || "Ứng dụng Windows") + '</span>';
          row.appendChild(info);

          const del = document.createElement("button");
          del.type = "button"; del.className = "rb-cln-del-sm";
          del.textContent = "Gỡ bỏ";
          del.onclick = () => {
            if (busy) return;
            if (res.admin && del.dataset.confirm !== "1") {
              del.dataset.confirm = "1"; del.textContent = "Xác nhận?";
              setTimeout(() => { if (del.isConnected) { del.dataset.confirm = ""; del.textContent = "Gỡ bỏ"; } }, 3500);
              return;
            }
            del.dataset.confirm = ""; del.textContent = "Gỡ bỏ";
            runWithProg(card, () => api.uninstallApp(app), () => {
              allApps = allApps.filter((x) => x !== app);
              drawList();
            }, (r) => ({ title: "Đã xóa thành công · " + app.name, app, icon: iconMap[app.name] || "", mono: mono(app.name), sub: r.freed > 0 ? ("Gỡ cài đặt & dọn thêm " + fmtSize(r.freed) + " tệp dư") : "Gỡ cài đặt & dọn sạch Registry" }));
          };
          row.appendChild(del);
          listBox.appendChild(row);
        });
        hydrateIcons(shown);
      };
      search.oninput = () => { query = search.value; drawList(); };
      drawList();
      attachFoot(card, () => renderCleanMenu(card));
      entries.scrollTop = entries.scrollHeight;
    }

    async function renderDeepView(card) {
      const api = window.rbClean;
      const stopScan = showScanning(card, "Dọn nhanh toàn máy", "Đang kiểm tra quyền hệ thống & bộ nhớ đệm…");
      const admRes = await api.isAdmin();
      stopScan();
      const admin = !!(admRes && admRes.admin);
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Dọn nhanh toàn máy</span><span class="rb-upd-badge" data-new="0"><i></i>Toàn diện</span></div>';
      card.appendChild(renderAdminBanner(card, admin));
      const scope = document.createElement("div");
      scope.className = "rb-cln-mv-paths";
      scope.innerHTML =
        '<div class="rb-mv-row"><span class="rb-mv-k">Dữ liệu Zalo</span><span class="rb-mv-v">Ảnh, Voice, Link, Sticker &amp; Cache</span></div>' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Hệ thống Windows</span><span class="rb-mv-v">Temp &amp; CrashDumps</span></div>' +
        '<div class="rb-mv-row"><span class="rb-mv-k">Thùng rác</span><span class="rb-mv-v">Dọn sạch toàn bộ ổ đĩa</span></div>';
      card.appendChild(scope);
      const acts = document.createElement("div");
      acts.className = "rb-cln-actions";
      const go = document.createElement("button");
      go.type = "button"; go.className = "rb-cln-go-del";
      go.textContent = "Bắt đầu dọn nhanh";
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
      const stopScan = showScanning(card, "Lưu trữ & Dọn dẹp", "Đang kiểm tra quyền hệ thống…");
      const admRes = await api.isAdmin().catch(() => ({ admin: false }));
      stopScan();
      const isAdm = !!(admRes && admRes.admin);
      card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Lưu trữ &amp; Dọn dẹp</span><span class="rb-upd-badge" data-new="' + (isAdm ? "0" : "1") + '"><i></i>' + (isAdm ? "Administrator" : "Giới hạn quyền") + '</span></div>';
      card.appendChild(renderAdminBanner(card, isAdm));

      const diskMini =
        '<svg viewBox="0 0 36 36"><defs>' +
          '<linearGradient id="rbClnDT" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>' +
          '<linearGradient id="rbClnDF" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>' +
        '</defs>' +
        '<path d="M7.5 6.5Q8 4.5 10.5 4.5H25.5Q28 4.5 28.5 6.5L32.4 22.8Q32.7 24.2 31 24.2H5Q3.3 24.2 3.6 22.8Z" fill="url(#rbClnDT)" stroke="rgba(255,255,255,0.6)" stroke-width="0.6"/>' +
        '<rect x="3.5" y="22.4" width="29" height="8.2" rx="2.5" fill="url(#rbClnDF)"/>' +
        '<rect x="6.5" y="26.1" width="15" height="1.4" rx="0.7" fill="#0f172a" opacity="0.7"/>' +
        '<circle cx="28" cy="26.8" r="1.4" fill="#30d158"/></svg>';
      const chev = '<svg class="rb-cln-chev" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';

      const list = document.createElement("div");
      list.className = "rb-cln-list";
      const mvUi = window.__rbInitMoveUi ? window.__rbInitMoveUi({ entries, onNotify }) : null;
      const opts = [
        ["Dọn dữ liệu Zalo", "Ảnh, Voice, Link, Sticker & Bộ nhớ đệm", "background:rgba(56,189,248,0.13);border:1px solid rgba(56,189,248,0.28);color:#38bdf8", '<svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path d="M3 6h18M7 12h10M10 18h4"/></svg>', () => renderZaloView(card), false],
        ["Quản lý ứng dụng", "Xem phần mềm đang cài & gỡ tệp dư thừa", "background:rgba(167,139,250,0.13);border:1px solid rgba(167,139,250,0.28);color:#c4b5fd", '<svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>', () => renderAppsView(card), false],
        ["Dọn nhanh toàn máy", "Zalo Cache, tệp tạm Windows & Thùng rác", "background:rgba(52,211,153,0.13);border:1px solid rgba(52,211,153,0.28);color:#6ee7b7", '<svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path d="m12 3-1.8 5.2L5 10l5.2 1.8L12 17l1.8-5.2L19 10l-5.2-1.8z"/></svg>', () => renderDeepView(card), false],
        ["Chuyển ổ ứng dụng", "Di chuyển sang ổ đĩa khác, giữ nguyên lối tắt", "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12)", diskMini, () => { if (mvUi) mvUi.renderMoveView(card, { renderAdminBanner, attachFoot, showScanning, backToMenu: () => renderCleanMenu(card) }); }, true],
      ];
      for (const [t, s, st, ico, fn, isDisk] of opts) {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "rb-cln-opt";
        btn.innerHTML = '<div style="display:flex;align-items:center;gap:11px;min-width:0"><div class="rb-cln-opt-ico' + (isDisk ? " is-disk" : "") + '" style="' + st + '">' + ico + '</div><div><strong>' + t + '</strong><small>' + s + '</small></div></div>' + chev;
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
