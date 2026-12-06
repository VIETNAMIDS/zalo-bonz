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
    const mono = (s) => String(s || "AP").replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "AP";
    const FOLDER_ICO = '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>';

    async function renderMoveView(card, { renderAdminBanner, attachFoot, showScanning, backToMenu }) {
      const cApi = window.rbClean;
      const mApi = window.rbMove;
      if (!cApi || !mApi) {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối chuyển ổ (rbMove). Hãy khởi động lại Zalo.</div>';
        attachFoot(card, backToMenu);
        return;
      }
      const stopScan = showScanning(card, "Chuyển ổ Ứng dụng", "Đang kiểm tra danh sách phần mềm & ổ đĩa…");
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
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Chuyển ổ Ứng dụng</span><span class="rb-upd-badge" data-new="0"><i></i>' + apps.length + ' app</span></div>';
        card.appendChild(renderAdminBanner(card, appsRes.admin));
        const sub = document.createElement("div");
        sub.className = "rb-upd-ask";
        sub.textContent = "Chọn phần mềm hoặc thư mục cài đặt muốn di chuyển sang ổ đĩa khác.";
        card.appendChild(sub);

        const pickSrcBtn = document.createElement("button");
        pickSrcBtn.type = "button"; pickSrcBtn.className = "rb-mv-pick";
        pickSrcBtn.innerHTML = FOLDER_ICO + '<span>Chọn thư mục trực tiếp trên máy</span>';
        pickSrcBtn.onclick = async () => {
          const pk = await mApi.pickDir();
          if (!pk || !pk.ok || !pk.path) return;
          const folder = pk.path.split(/[\\/]+/).filter(Boolean).pop() || pk.path;
          selectDest({ name: folder, loc: pk.path, customDir: pk.path });
        };
        card.appendChild(pickSrcBtn);

        const search = document.createElement("input");
        search.type = "text"; search.className = "rb-cln-search";
        search.placeholder = "Tìm ứng dụng…";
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
          card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="0"><i></i>' + fmtSize(srcRes.bytes) + '</span></div>';
          card.appendChild(renderAdminBanner(card, appsRes.admin));
          const infoBox = document.createElement("div");
          infoBox.className = "rb-cln-mv-paths";
          infoBox.innerHTML =
            '<div class="rb-mv-row"><span class="rb-mv-k">Thư mục hiện tại (' + srcRes.count.toLocaleString("en-US") + ' tệp)</span><span class="rb-mv-v">' + esc(srcRes.realSrc) + '</span></div>' +
            '<div class="rb-mv-row"><span class="rb-mv-k">Đích chuyển mới</span><span class="rb-mv-v" style="color:#93c5fd" data-mv-dst>' + esc(destParent + "\\" + folder) + '</span></div>';
          card.appendChild(infoBox);

          const drvRow = document.createElement("div");
          drvRow.className = "rb-cln-drv-row";
          drives.forEach((d) => {
            const b = document.createElement("button");
            b.type = "button";
            const p = d.id + "\\Apps";
            b.className = "rb-cln-drv" + (destParent.toUpperCase() === p.toUpperCase() ? " on" : "");
            b.innerHTML = '<b>' + esc(d.id) + '\\Apps</b><span>Còn ' + d.freeGb + ' GB</span>';
            b.onclick = () => { destParent = p; drawDest(); };
            drvRow.appendChild(b);
          });
          const pickBtn = document.createElement("button");
          pickBtn.type = "button"; pickBtn.className = "rb-cln-drv";
          pickBtn.innerHTML = '<b>Thư mục khác…</b><span>Tự chọn vị trí</span>';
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
          go.textContent = "Chuyển sang vị trí mới";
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
          '<div class="rb-upd-head"><span class="rb-upd-title" data-mtitle>Đang chuyển ' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="1" data-mbadge><i></i>Đang xử lý</span></div>' +
          '<div class="rb-upd-prog-box rb-cln-prog-card">' +
            '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px;min-width:0"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-mstep>Đang chuẩn bị…</span></div><span class="rb-upd-pct" data-mpct>0%</span></div>' +
            '<div class="rb-upd-track"><div class="rb-upd-bar" data-mbar style="width:0%"></div></div>' +
            '<div style="font-size:11px;color:#93c5fd;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-mdet></div>' +
            '<div class="rb-upd-log" data-mlog style="max-height:105px;margin-top:6px"></div>' +
          '</div>';
        attachFoot(card, showAppPicker);
        const titleEl = card.querySelector("[data-mtitle]");
        const badgeEl = card.querySelector("[data-mbadge]");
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
          r.innerHTML = "<b>[" + ts + "]</b> " + esc(m) + (det ? ' <span style="color:#94a3b8">' + esc(det) + "</span>" : "");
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
            if (titleEl) titleEl.textContent = "Cần quyền Administrator";
            if (badgeEl) { badgeEl.setAttribute("data-new", "0"); badgeEl.innerHTML = "<i></i>Bị chặn"; }
            card.insertBefore(renderAdminBanner(card, false, res.error), card.querySelector(".rb-back-row"));
            return;
          }
          if (!res || !res.ok) {
            if (titleEl) titleEl.textContent = "Không thể chuyển " + app.name;
            if (badgeEl) { badgeEl.setAttribute("data-new", "0"); badgeEl.innerHTML = "<i></i>Lỗi"; }
            if (stEl) stEl.textContent = "Lỗi: " + (res && res.error || "Không thể chuyển");
            addLog("Lỗi: " + (res && res.error));
            return;
          }
          const sec = ((Date.now() - t0) / 1000).toFixed(1);
          if (pEl) pEl.textContent = "100%";
          if (bEl) bEl.style.width = "100%";
          if (typeof onNotify === "function") onNotify("Đã chuyển " + app.name + " sang " + res.dst);
          setTimeout(() => {
            const pBox = card.querySelector(".rb-cln-prog-card");
            if (!pBox || !pBox.isConnected) return;
            if (titleEl) titleEl.textContent = "Đã chuyển " + app.name;
            if (badgeEl) { badgeEl.setAttribute("data-new", "0"); badgeEl.innerHTML = "<i></i>Hoàn tất · " + sec + "s"; }
            const box = document.createElement("div");
            box.className = "rb-cln-mv-paths";
            box.style.marginTop = "8px";
            box.innerHTML =
              '<div class="rb-mv-row"><span class="rb-mv-k">Thư mục cũ</span><span class="rb-mv-v" style="color:#94a3b8">' + esc(res.src) + '</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Vị trí mới</span><span class="rb-mv-v">' + esc(res.dst) + '</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Dữ liệu</span><span class="rb-mv-v">' + Number(res.files || 0).toLocaleString("en-US") + ' tệp · ' + esc(fmtSize(res.bytes)) + '</span></div>' +
              '<div class="rb-mv-row"><span class="rb-mv-k">Liên kết</span><span class="rb-mv-v"><span class="rb-mv-dot"></span>NTFS Junction đang hoạt động</span></div>';
            pBox.replaceWith(box);
            entries.scrollTop = entries.scrollHeight;
          }, 360);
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
