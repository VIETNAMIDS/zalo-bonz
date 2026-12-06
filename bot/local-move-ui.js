(() => {
  window.__rbInitMoveUi = function ({ entries, onNotify }) {
    let moving = false;
    const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const fmtSize = (b) => {
      const n = Number(b) || 0;
      if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
      if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB";
      if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
      return n + " B";
    };
    const GRADS = [
      "linear-gradient(135deg,#0ea5e9,#6366f1)", "linear-gradient(135deg,#10b981,#06b6d4)",
      "linear-gradient(135deg,#8b5cf6,#ec4899)", "linear-gradient(135deg,#f59e0b,#ef4444)",
      "linear-gradient(135deg,#3b82f6,#14b8a6)",
    ];
    const hashBg = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return GRADS[Math.abs(h) % GRADS.length]; };
    const mono = (s) => String(s || "AP").replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "AP";

    async function renderMoveView(card, { renderAdminBanner, attachFoot, showScanning, backToMenu }) {
      const cApi = window.rbClean;
      const mApi = window.rbMove;
      if (!cApi || !mApi) {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối chuyển ổ (rbMove). Hãy khởi động lại Zalo.</div>';
        attachFoot(card, backToMenu);
        return;
      }
      const stopScan = showScanning(card, "Chuyển đổi ổ Ứng dụng", "Đang quét danh sách phần mềm & ổ đĩa trên PC…");
      const [appsRes, drvRes] = await Promise.all([cApi.listApps(), mApi.getDrives()]);
      stopScan();

      if (!appsRes || !appsRes.ok) {
        card.innerHTML = '<div class="rb-upd-ask">Lỗi đọc ứng dụng: ' + esc(appsRes && appsRes.error) + '</div>';
        attachFoot(card, backToMenu);
        return;
      }

      const apps = appsRes.apps || [];
      const drives = (drvRes && drvRes.ok && drvRes.drives) || [];
      const iconMap = {};
      for (const a of apps) if (a.iconData) iconMap[a.name] = a.iconData;
      let query = "";

      const showAppPicker = () => {
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Chuyển đổi ổ Ứng dụng</span><span class="rb-upd-badge" data-new="0"><i></i>Auto Setup</span></div>';
        card.appendChild(renderAdminBanner(card, appsRes.admin));
        const sub = document.createElement("div");
        sub.className = "rb-upd-ask";
        sub.textContent = "Bước 1: Chọn ứng dụng muốn chuyển sang ổ đĩa/thư mục khác (giữ nguyên Shortcut & chạy bình thường).";
        card.appendChild(sub);

        const pickSrcBtn = document.createElement("button");
        pickSrcBtn.type = "button"; pickSrcBtn.className = "rb-cln-act";
        pickSrcBtn.style.marginBottom = "8px";
        pickSrcBtn.textContent = "📂 Tự chọn thư mục ứng dụng/game bất kỳ trên máy…";
        pickSrcBtn.onclick = async () => {
          const pk = await mApi.pickDir();
          if (!pk || !pk.ok || !pk.path) return;
          const folder = pk.path.split(/[\\/]+/).filter(Boolean).pop() || pk.path;
          selectDest({ name: folder, loc: pk.path, customDir: pk.path });
        };
        card.appendChild(pickSrcBtn);

        const search = document.createElement("input");
        search.type = "text"; search.className = "rb-cln-search";
        search.placeholder = "Tìm ứng dụng muốn chuyển ổ…";
        search.value = query;
        card.appendChild(search);

        const listBox = document.createElement("div");
        listBox.className = "rb-cln-apps";
        card.appendChild(listBox);

        const draw = () => {
          const q = query.trim().toLowerCase();
          const filtered = q ? apps.filter((a) => String(a.name || "").toLowerCase().includes(q)) : apps;
          listBox.replaceChildren();
          if (!filtered.length) { listBox.innerHTML = '<div class="rb-upd-ask">Không tìm thấy ứng dụng phù hợp.</div>'; return; }
          const shown = filtered.slice(0, 100);
          shown.forEach((app) => {
            const row = document.createElement("div");
            row.className = "rb-cln-app";
            const ico = document.createElement("div");
            ico.className = "rb-cln-app-ico"; ico.dataset.mvIco = app.name;
            ico.style.cssText = "width:34px;min-width:34px;height:34px;flex:0 0 34px;border-radius:9px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;font-size:12px;font-weight:800;color:#fff;background:" + hashBg(app.name);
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
            const locText = app.loc || app.pub || "Ứng dụng Windows";
            info.innerHTML = '<b>' + esc(app.name) + '</b><span>' + esc(locText) + (app.sizeMb > 0 ? " · " + app.sizeMb + " MB" : "") + '</span>';
            row.appendChild(info);

            const btn = document.createElement("button");
            btn.type = "button"; btn.className = "rb-cln-mv-btn";
            btn.textContent = "Chuyển ổ";
            btn.onclick = () => selectDest(app);
            row.appendChild(btn);
            listBox.appendChild(row);
          });
          if (typeof cApi.getIcons === "function") {
            const miss = shown.filter((a) => iconMap[a.name] === undefined).slice(0, 16);
            if (miss.length) {
              cApi.getIcons(miss.map((a) => ({ name: a.name, icon: a.icon, uninst: a.uninst }))).then((r) => {
                if (!r || !r.ok || !r.icons || !listBox.isConnected) return;
                for (const a of miss) iconMap[a.name] = r.icons[a.name] || "";
                listBox.querySelectorAll("[data-mv-ico]").forEach((box) => {
                  const src = iconMap[box.dataset.mvIco];
                  if (src && !box.querySelector("img")) {
                    const img = document.createElement("img"); img.src = src; img.alt = "";
                    img.style.cssText = "position:absolute;inset:2px;width:30px;height:30px;border-radius:7px;object-fit:contain";
                    box.appendChild(img);
                  }
                });
              }).catch(() => {});
            }
          }
        };
        search.oninput = () => { query = search.value; draw(); };
        draw();
        attachFoot(card, backToMenu);
        entries.scrollTop = entries.scrollHeight;
      };

      const selectDest = async (app) => {
        const st = showScanning(card, "Kiểm tra thư mục " + app.name, "Đang phân tích vị trí cài đặt & dung lượng thực tế…");
        const srcRes = await mApi.resolveSrc(app);
        st();
        if (!srcRes || !srcRes.ok) {
          card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Không thể chuyển ' + esc(app.name) + '</span></div>' +
            '<div class="rb-upd-ask">' + esc(srcRes && srcRes.error || "Không tìm thấy thư mục riêng của ứng dụng.") + '</div>';
          attachFoot(card, showAppPicker);
          return;
        }
        const curDrive = srcRes.realSrc.slice(0, 2).toUpperCase();
        const otherDrives = drives.filter((d) => d.id.toUpperCase() !== curDrive);
        let destParent = otherDrives[0] ? (otherDrives[0].id + "\\Apps") : "D:\\Apps";

        const drawDest = () => {
          const folder = srcRes.src.split(/[\\/]+/).pop();
          card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Chuyển: ' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="0"><i></i>' + fmtSize(srcRes.bytes) + '</span></div>';
          card.appendChild(renderAdminBanner(card, appsRes.admin));
          const infoBox = document.createElement("div");
          infoBox.className = "rb-cln-mv-paths";
          infoBox.innerHTML =
            '<div><span>Nguồn hiện tại (' + srcRes.count + ' tệp):</span><b>' + esc(srcRes.realSrc) + '</b></div>' +
            '<div><span>Thư mục đích mới:</span><b style="color:#6ee7b7" data-mv-dst>' + esc(destParent + "\\" + folder) + '</b></div>';
          card.appendChild(infoBox);

          const drvRow = document.createElement("div");
          drvRow.className = "rb-cln-drv-row";
          drives.forEach((d) => {
            const b = document.createElement("button");
            b.type = "button";
            const p = d.id + "\\Apps";
            b.className = "rb-cln-drv" + (destParent.toUpperCase() === p.toUpperCase() ? " on" : "");
            b.innerHTML = '<b>' + esc(d.id) + '\\Apps</b><span>Trống ' + d.freeGb + ' GB</span>';
            b.onclick = () => { destParent = p; drawDest(); };
            drvRow.appendChild(b);
          });
          const pickBtn = document.createElement("button");
          pickBtn.type = "button"; pickBtn.className = "rb-cln-drv";
          pickBtn.innerHTML = '<b>📁 Chọn thư mục…</b><span>Tự chọn đường dẫn</span>';
          pickBtn.onclick = async () => {
            const pk = await mApi.pickDir();
            if (pk && pk.ok && pk.path) { destParent = pk.path; drawDest(); }
          };
          drvRow.appendChild(pickBtn);
          card.appendChild(drvRow);

          const acts = document.createElement("div");
          acts.className = "rb-cln-actions";
          const go = document.createElement("button");
          go.type = "button"; go.className = "rb-cln-go-all";
          go.style.flex = "1";
          go.textContent = "Bắt đầu chuyển ổ & Setup Full";
          go.onclick = () => runMove(app, destParent);
          acts.appendChild(go);
          card.appendChild(acts);
          attachFoot(card, showAppPicker);
          entries.scrollTop = entries.scrollHeight;
        };
        drawDest();
      };

      const runMove = async (app, destParent) => {
        if (moving) return;
        moving = true;
        const t0 = Date.now();
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Đang chuyển ' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="1"><i></i>Đang chạy</span></div>' +
          '<div class="rb-upd-prog-box rb-cln-prog-card">' +
            '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px;min-width:0"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-mstep>Đang chuẩn bị…</span></div><span class="rb-upd-pct" data-mpct>0%</span></div>' +
            '<div class="rb-upd-track"><div class="rb-upd-bar" data-mbar style="width:0%"></div></div>' +
            '<div style="font-size:11px;color:#93c5fd;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-mdet></div>' +
            '<div class="rb-upd-log" data-mlog style="max-height:105px;margin-top:6px"></div>' +
          '</div>';
        attachFoot(card, showAppPicker);
        const stEl = card.querySelector("[data-mstep]");
        const pEl = card.querySelector("[data-mpct]");
        const bEl = card.querySelector("[data-mbar]");
        const dEl = card.querySelector("[data-mdet]");
        const logEl = card.querySelector("[data-mlog]");
        const addLog = (m, det) => {
          if (!logEl || !m) return;
          const s = Math.max(0, Math.floor((Date.now() - t0) / 1000));
          const ts = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
          const r = document.createElement("div");
          r.innerHTML = "<b>[" + ts + "]</b> " + esc(m) + (det ? ' <span style="color:#7dd3fc">' + esc(det) + "</span>" : "");
          logEl.appendChild(r);
          while (logEl.childElementCount > 24) logEl.firstElementChild.remove();
          logEl.scrollTop = logEl.scrollHeight;
        };
        const unsub = mApi.onProgress((info) => {
          if (!info) return;
          const pct = Math.max(0, Math.min(100, Number(info.pct) || 0));
          if (pEl) pEl.textContent = pct + "%";
          if (bEl) bEl.style.width = pct + "%";
          if (stEl && info.label) stEl.textContent = info.label;
          if (dEl) dEl.textContent = info.detail || "";
          if (info.log !== false) addLog(info.label, info.detail);
          entries.scrollTop = entries.scrollHeight;
        });
        try {
          const res = await mApi.moveApp({ app, destParent });
          const sp = card.querySelector(".rb-upd-spin");
          if (sp) sp.remove();
          if (res && res.needAdmin) {
            card.querySelector(".rb-cln-prog-card")?.remove();
            card.insertBefore(renderAdminBanner(card, false, res.error), card.querySelector(".rb-back-row"));
            return;
          }
          if (!res || !res.ok) {
            if (stEl) stEl.textContent = "Lỗi: " + (res && res.error || "Không thể chuyển");
            addLog("Lỗi: " + (res && res.error));
            return;
          }
          const sec = ((Date.now() - t0) / 1000).toFixed(1);
          if (pEl) pEl.textContent = "100%";
          if (bEl) bEl.style.width = "100%";
          if (typeof onNotify === "function") onNotify("Chúc mừng! Đã chuyển " + app.name + " sang " + res.dst);
          setTimeout(() => {
            const pBox = card.querySelector(".rb-cln-prog-card");
            if (!pBox || !pBox.isConnected) return;
            const cong = document.createElement("div");
            cong.className = "rb-cln-congrats";
            cong.innerHTML =
              '<div class="rb-cln-cong-head">' +
                '<div class="rb-cln-cong-ico"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></div>' +
                '<div style="flex:1;min-width:0"><b>Chúc mừng! Đã chuyển &amp; Setup ' + esc(app.name) + ' thành công!</b><small>Đích mới: ' + esc(res.dst) + '</small></div>' +
              '</div>' +
              '<div class="rb-cln-done-stats">' +
                '<span class="rb-cln-stat">Đã chuyển: <b>' + res.files + ' tệp</b></span>' +
                '<span class="rb-cln-stat">Dung lượng: <b>' + esc(fmtSize(res.bytes)) + '</b></span>' +
                '<span class="rb-cln-stat">Junction: <b>Hoạt động bth (' + sec + 's)</b></span>' +
              '</div>';
            pBox.replaceWith(cong);
            entries.scrollTop = entries.scrollHeight;
          }, 900);
        } finally {
          try { unsub(); } catch {}
          moving = false;
        }
      };

      showAppPicker();
    }

    return { renderMoveView };
  };
})();
