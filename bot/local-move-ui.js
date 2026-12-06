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
    const macDiskSvg = (dp, uid) => {
      const led = dp >= 80 ? "#f59e0b" : "#30d158";
      return `<svg viewBox="0 0 36 36"><defs>` +
        `<linearGradient id="rbMvT${uid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="48%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>` +
        `<linearGradient id="rbMvF${uid}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#94a3b8"/><stop offset="45%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>` +
        `</defs>` +
        `<path d="M7.5 6.5Q8 4.5 10.5 4.5H25.5Q28 4.5 28.5 6.5L32.4 22.8Q32.7 24.2 31 24.2H5Q3.3 24.2 3.6 22.8Z" fill="url(#rbMvT${uid})" stroke="rgba(255,255,255,0.65)" stroke-width="0.6"/>` +
        `<path d="M10.5 4.8H18.5L12.5 23.6H6Z" fill="rgba(255,255,255,0.28)"/>` +
        `<g transform="translate(13.4,7.4) scale(0.38)" fill="#475569" opacity="0.62">` +
          `<path d="M14.9 4.5c.6-.7 1-1.7.9-2.7-.9.1-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"/>` +
          `<path d="M17.3 12.6c0-2 1.6-2.9 1.7-3-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7s-1.6-.7-2.6-.7c-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2.1 2.5 2 1 0 1.4-.7 2.6-.7s1.5.7 2.6.7 1.8-1 2.5-2c.8-1.1 1.1-2.2 1.1-2.3 0-.1-2.2-.8-2.2-3.1z"/>` +
        `</g>` +
        `<rect x="3.5" y="22.4" width="29" height="8.2" rx="2.5" fill="url(#rbMvF${uid})" stroke="rgba(255,255,255,0.28)" stroke-width="0.5"/>` +
        `<rect x="6.5" y="26.1" width="16" height="1.5" rx="0.75" fill="#0f172a" opacity="0.68"/>` +
        `<circle cx="28" cy="26.8" r="1.4" fill="${led}"/><circle cx="28" cy="26.8" r="2.8" fill="${led}" opacity="0.28"/>` +
      `</svg>`;
    };
    const appThumbHtml = (app, iconMap) => {
      const ico = iconMap[app.name];
      return '<div class="rb-cln-app-ico" style="width:32px;min-width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;font-weight:700;color:#cbd5e1;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.10)">' +
        (ico ? '<img src="' + esc(ico) + '" alt="" style="width:26px;height:26px;object-fit:contain">' : esc(mono(app.name))) +
      '</div>';
    };
    const buildTransferHero = (app, iconMap, srcPath, dstPath, dstPct, uidPrefix) =>
      '<div class="rb-mv-hero">' +
        '<div class="rb-mv-node">' + appThumbHtml(app, iconMap) +
          '<div class="rb-mv-node-txt"><b>' + esc(app.name) + '</b><span title="' + esc(srcPath) + '">' + esc(srcPath) + '</span></div>' +
        '</div>' +
        '<div class="rb-mv-arrow"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></div>' +
        '<div class="rb-mv-node"><div class="rb-mv-disk">' + macDiskSvg(dstPct, uidPrefix + "h") + '</div>' +
          '<div class="rb-mv-node-txt"><b style="color:#93c5fd">' + esc(dstPath.slice(0, 2).toUpperCase()) + ' Đích mới</b><span title="' + esc(dstPath) + '">' + esc(dstPath) + '</span></div>' +
        '</div>' +
      '</div>';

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
          const dstFull = destParent + "\\" + folder;
          const uidBase = "mv" + Date.now();
          const curDrvObj = drives.find((d) => dstFull.toUpperCase().startsWith(d.id.toUpperCase()));
          const dstPct = curDrvObj ? (Number(curDrvObj.pct) || Math.round(((curDrvObj.usedGb || 0) * 100) / Math.max(1, (curDrvObj.usedGb || 0) + (curDrvObj.freeGb || 0)))) : 40;
          card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Chuyển ' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="0"><i></i>' + srcRes.count.toLocaleString("en-US") + ' tệp · ' + fmtSize(srcRes.bytes) + '</span></div>';
          card.appendChild(renderAdminBanner(card, appsRes.admin));
          const hero = document.createElement("div");
          hero.innerHTML = buildTransferHero(app, iconMap, srcRes.realSrc, dstFull, dstPct, uidBase);
          card.appendChild(hero.firstElementChild);

          const drvRow = document.createElement("div");
          drvRow.className = "rb-cln-drv-row";
          drives.forEach((d, idx) => {
            const b = document.createElement("button");
            b.type = "button";
            const p = d.id + "\\Apps";
            const tot = d.totalGb || Math.round(((d.usedGb || 0) + (d.freeGb || 0)) * 10) / 10;
            const dp = Math.max(2, Math.min(100, Number(d.pct) || Math.round(((d.usedGb || 0) * 100) / Math.max(1, tot))));
            const lbl = d.label ? (" · " + d.label) : "";
            b.className = "rb-cln-drv" + (destParent.toUpperCase() === p.toUpperCase() ? " on" : "");
            b.innerHTML =
              '<div class="rb-mv-disk">' + macDiskSvg(dp, uidBase + "_" + idx) + '</div>' +
              '<div class="rb-mv-drv-info">' +
                '<b>' + esc(d.id + "\\Apps" + lbl) + '</b>' +
                '<span>Trống ' + d.freeGb + (tot > 0 ? (" / " + tot) : "") + ' GB</span>' +
                '<div class="rb-mv-dbar"><div class="rb-mv-dfill" style="width:' + dp + '%"></div></div>' +
              '</div>';
            b.onclick = () => { destParent = p; drawDest(); };
            drvRow.appendChild(b);
          });
          const pickBtn = document.createElement("button");
          pickBtn.type = "button"; pickBtn.className = "rb-cln-drv";
          pickBtn.innerHTML =
            '<div class="rb-mv-disk" style="border-radius:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.10);color:#93c5fd">' + FOLDER_ICO + '</div>' +
            '<div class="rb-mv-drv-info"><b>Chọn thư mục…</b><span>Vị trí tùy chọn</span></div>';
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
          go.textContent = "Bắt đầu chuyển sang " + dstFull.slice(0, 2).toUpperCase();
          go.onclick = () => runMove(app, destParent, srcRes.realSrc, dstFull, dstPct);
          acts.appendChild(go);
          card.appendChild(acts);
          attachFoot(card, showAppPicker);
          entries.scrollTop = entries.scrollHeight;
        };
        drawDest();
      };

      const runMove = async (app, destParent, previewSrc, previewDst, dstPct) => {
        if (moving) return;
        moving = true;
        const t0 = Date.now();
        const heroHtml = previewSrc && previewDst ? buildTransferHero(app, iconMap, previewSrc, previewDst, dstPct || 40, "run" + t0) : "";
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title" data-mtitle>Đang chuyển ' + esc(app.name) + '</span><span class="rb-upd-badge" data-new="1" data-mbadge><i></i>Đang xử lý</span></div>' +
          heroHtml +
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
