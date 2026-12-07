(() => {
  window.__rbRenderSettingDataSub = ({ mod, flash, draw, ex, chev, fmtSize }) => {
    const qpn = mod("QPNp")?.a || null;
    const resCtrl = qpn?.ResController || null;
    const diskMod = mod("7r+T")?.a || null;
    const jdhv = mod("jDHv")?.ModuleContainer || null;
    const dyMod = mod("Dy6U")?.a || mod("Dy6U")?.default || null;
    const migTok = mod("tx+P")?.a || null;
    const kcMod = mod("kcIR")?.a || null;
    const zUtil = mod("z0WU")?.default || null;
    const frMgr = mod("UiPd")?.default || null;
    const grpMgr = mod("Gm1y")?.default || null;
    const idxMod = mod("1pet") || null;

    if (!ex.dataSub) ex.dataSub = "overview";
    if (!ex.mediaSel) ex.mediaSel = {};
    if (!ex.mediaPhotos) ex.mediaPhotos = {};
    if (!ex.mediaMeta) ex.mediaMeta = {};
    if (typeof ex.mediaSort !== "string") ex.mediaSort = "desc";
    if (typeof ex.mediaSearch !== "string") ex.mediaSearch = "";

    const esc = (s) => String(s || "").replace(/[<>&"]/g, "");
    const toImgUrl = (p) => {
      if (!p) return "";
      if (/^(https?:|data:|blob:|zalo:|file:)/i.test(p)) return p;
      try { if (zUtil?.transformLocalUrl) return zUtil.transformLocalUrl(p); } catch {}
      return "file:///" + String(p).replace(/\\/g, "/").replace(/^\/+/, "");
    };
    const rGet = (k) => {
      try {
        const v = resCtrl?.data?.get?.(k);
        return v && v[k] !== undefined ? v[k] : undefined;
      } catch { return undefined; }
    };

    if (resCtrl && !window.__rbResCalcInit) {
      window.__rbResCalcInit = true;
      try { resCtrl.fastCalculate(idxMod?.ResMntTriggerSource?.RESMGMT_TAB_MOUNTED || "RESMGMT_TAB_MOUNTED"); } catch {}
    }

    const ov = (() => { try { return JSON.parse(dyMod?.getOverviewPageData?.() || "{}"); } catch { return {}; } })();
    const det = (() => { try { return JSON.parse(dyMod?.getDetailPageData?.() || "{}"); } catch { return {}; } })();
    const disk = (() => { try { return diskMod?.analyzeMainDisk?.() || { total: 1, free: 0 }; } catch { return { total: 1, free: 0 }; } })();
    const migCtrl = (() => { try { return migTok && jdhv ? jdhv.resolve(migTok) : null; } catch { return null; } })();

    const zaloLocal = Number(rGet("zaloLocalSize") ?? ov.zaloLocalSize ?? 0);
    const appData = Number(rGet("appDataSize") ?? ov.appDataSize ?? 0);
    const zaRF = Number(rGet("zaRFSize") ?? ov.zaRFSize ?? 0);
    const zTemp = Number(rGet("zTempSize") ?? ov.zTempSize ?? 0);
    const zaloTemp = Number(rGet("zaloTempSize") ?? ov.zaloTempSize ?? 0);
    const zaloDB = Number(rGet("zaloDBSearchSize") ?? ov.zaloDBSearchSize ?? 0);
    const otherAcc = Number(rGet("otherAccountsSize") ?? ov.otherAccountsSize ?? 0);
    const convSize = Number(rGet("convDataSize") ?? ov.convDataSize ?? 0);
    const rawTotal = zaloLocal + appData + zaRF + zTemp + zaloTemp + zaloDB;
    const totalBytes = rawTotal || Number(ex.scanTotal || 0);
    const mediaBytes = rawTotal ? convSize : Number(ex.scanMedia || 0);
    const otherBytes = rawTotal ? Math.max(0, totalBytes - mediaBytes - zaRF - otherAcc) : Number(ex.scanOther || 0);

    if (!rawTotal && !totalBytes && window.rbClean?.scanZalo && !ex.scanningFallback) {
      ex.scanningFallback = true;
      window.rbClean.scanZalo().then((r) => {
        if (r?.ok && r.summary) {
          const s = r.summary;
          ex.scanMedia = (s.images?.bytes || 0) + (s.voice?.bytes || 0) + (s.link?.bytes || 0) + (s.sticker?.bytes || 0);
          ex.scanOther = s.cache?.bytes || 0;
          ex.scanTotal = ex.scanMedia + ex.scanOther;
          draw();
        }
      }).catch(() => {});
    }

    const drvPath = ex.driveLabel || "(C:)";
    if (!ex.driveLabel && migCtrl?.getCurrentDriveDisplayInfoLive) {
      migCtrl.getCurrentDriveDisplayInfoLive().then((d) => {
        if (d?.path) { ex.driveLabel = (d.label ? d.label + " " : "") + "(" + d.path.replace(/\\$/, "") + ")"; draw(); }
      }).catch(() => {});
    }

    const getConvs = () => {
      const live = rGet("convs") || [];
      const base = live.length ? live : (Array.isArray(det.convs) ? det.convs : []);
      const hid = ex.mediaHidden ? (resCtrl?.dataHiddenConversations?.length ? resCtrl.dataHiddenConversations : (Array.isArray(det.dataHiddenConversations) ? det.dataHiddenConversations : [])) : [];
      const seen = new Set();
      return [...base, ...hid].filter((c) => {
        if (!c || !c.userId || seen.has(c.userId)) return false;
        seen.add(c.userId);
        const a = c.amount || {};
        return ((a.imagesSize || 0) + (a.videosSize || 0) + (a.filesSize || 0)) > 0;
      });
    };

    const getConvInfo = (c) => {
      const id = String(c.convId || c.userId || "");
      const m = ex.mediaMeta[id];
      let name = m?.name || c.displayName || "";
      let av = m?.avatar || c.avatar || "";
      if (!name || !av) {
        const isGrp = id.startsWith("g");
        try {
          if (isGrp) {
            if (!name && grpMgr?.getDName) name = grpMgr.getDName(id) || name;
            if (!av && grpMgr?.getFullInfoGroupById && !m?.req) {
              ex.mediaMeta[id] = { req: true, name, avatar: av };
              grpMgr.getFullInfoGroupById(id).then((g) => {
                ex.mediaMeta[id] = { req: true, name: g?.displayName || name, avatar: g?.avatar || av };
                draw();
              }).catch(() => {});
            }
          } else {
            if (!name && frMgr?.getDName) name = frMgr.getDName(id) || name;
            if (!av && frMgr?.getProfileFriendById && !m?.req) {
              ex.mediaMeta[id] = { req: true, name, avatar: av };
              frMgr.getProfileFriendById(id).then((u) => {
                ex.mediaMeta[id] = { req: true, name: u?.displayName || name, avatar: u?.avatar || av };
                draw();
              }).catch(() => {});
            }
          }
        } catch {}
      }
      return { id, name: name || id, avatar: av };
    };

    const getConvImages = (convId) => {
      const imgs = [];
      try {
        const c = kcMod?.get?.(convId);
        if (Array.isArray(c?.imagePaths)) imgs.push(...c.imagePaths);
      } catch {}
      if (!imgs.length && Array.isArray(resCtrl?.dataOverview)) {
        for (const it of resCtrl.dataOverview) {
          const p = it?.path || "";
          if (p.includes(convId) && /\.(jpe?g|png|webp|gif|bmp)$/i.test(p)) imgs.push(p);
          if (imgs.length >= 12) break;
        }
      }
      return [...new Set(imgs)].slice(0, 12);
    };

    if (ex.dataSub === "move") {
      const drives = Array.isArray(ex.moveDrives) ? ex.moveDrives : [];
      const selPath = ex.moveSel || drives[0]?.path || "";
      const sel = drives.find((d) => d.path === selPath) || drives[0] || null;
      const freeTxt = sel ? fmtSize(Math.max(0, (sel.totalSpace || 0) - (sel.usedSpace || 0))) + " trống" : "";
      const opts = drives.map((d) => '<option value="' + esc(d.path) + '"' + (d.path === sel?.path ? " selected" : "") + '>' + esc((d.label ? d.label + " " : "") + "(" + d.path.replace(/\\$/, "") + ") - " + fmtSize(Math.max(0, (d.totalSpace || 0) - (d.usedSpace || 0))) + " trống") + '</option>').join("");
      const html =
        '<div class="rb-st-sec"><div class="rb-st-box" style="padding:14px">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' +
            '<button type="button" class="rb-st-btn-no" data-mback style="padding:4px 10px;border-radius:999px;font-size:11.5px">← Quay lại</button>' +
            '<span style="font-size:13.5px;font-weight:700;color:#f8fafc">Chuyển Dữ liệu ruaxbonz sang ổ đĩa khác</span>' +
          '</div>' +
          (ex.moveLoading ? '<div style="font-size:12px;color:#94a3b8;padding:12px 0">Đang kiểm tra các ổ đĩa khả dụng…</div>'
            : !drives.length ? '<div style="font-size:12px;color:#cbd5e1;padding:10px 0">Không còn ổ đĩa nào khác khả dụng trên máy của bạn.</div>'
            : '<div style="font-size:11.5px;color:#94a3b8;margin-bottom:6px">Chuyển tới:</div>' +
              '<select class="rb-st-sel" data-msel style="width:100%;max-width:none;height:36px;margin-bottom:12px">' + opts + '</select>' +
              '<div style="padding:10px 12px;border-radius:10px;background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);font-size:11.5px;color:#cbd5e1;line-height:1.5;margin-bottom:12px">' +
                '<div style="font-weight:700;color:#f8fafc">Thời gian dự kiến: ~2 phút' + (freeTxt ? " · Đích còn " + freeTxt : "") + '</div>' +
                '<div>Bạn sẽ không thể sử dụng ứng dụng trong khi đang chuyển dữ liệu</div>' +
              '</div>' +
              (ex.moveOver ? '<div style="padding:10px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(248,113,113,.35);font-size:11.5px;color:#fecaca;margin-bottom:12px">Ổ đĩa đích đã có dữ liệu ruaxbonz cũ. Xác nhận tiếp tục sẽ ghi đè dữ liệu cũ.</div>' : '') +
              '<div style="display:flex;justify-content:flex-end;gap:8px">' +
                '<button type="button" class="rb-st-btn-no" data-mback>Hủy</button>' +
                '<button type="button" class="rb-st-btn-ok" data-mgo>' + (ex.moveOver ? "Xác nhận ghi đè & Chuyển" : "Chuyển dữ liệu") + '</button>' +
              '</div>') +
        '</div></div>';
      const bind = (card) => {
        card.querySelectorAll("[data-mback]").forEach((b) => b.addEventListener("click", () => { ex.dataSub = "overview"; ex.moveOver = false; draw(); }));
        card.querySelector("[data-msel]")?.addEventListener("change", (e) => { ex.moveSel = e.target.value; ex.moveOver = false; draw(); });
        card.querySelector("[data-mgo]")?.addEventListener("click", () => {
          if (!migCtrl || !sel) return flash("Không kết nối được bộ chuyển ổ đĩa.", true);
          const hasOld = !ex.moveOver && migCtrl.isZaloDataExisted?.(sel.path);
          if (hasOld) { ex.moveOver = true; return draw(); }
          try {
            migCtrl.startMigrate({ migrateDataSize: totalBytes, dest: { label: sel.label || "", path: sel.path, freeSpace: Math.max(0, (sel.totalSpace || 0) - (sel.usedSpace || 0)) }, hasUserDataOnDest: !!ex.moveOver });
            flash("Đang bắt đầu chuyển dữ liệu sang " + sel.path + "…");
          } catch { flash("Không thể bắt đầu chuyển dữ liệu.", true); }
        });
      };
      return { html, bind };
    }

    if (ex.dataSub === "media") {
      if (resCtrl && !ex.mediaScanInit) {
        ex.mediaScanInit = true;
        try { resCtrl.fastCalculate(idxMod?.ResMntTriggerSource?.RESMGMT_TAB_MOUNTED || "RESMGMT_TAB_MOUNTED"); } catch {}
        try { if (!getConvs().length) resCtrl.calculate?.("ROUTINE"); } catch {}
      }
      const rawConvs = getConvs();
      const renderRows = () => {
        const q = ex.mediaSearch.trim().toLowerCase();
        const filtered = rawConvs.map((c) => {
          const info = getConvInfo(c);
          const a = c.amount || {};
          const tot = (a.imagesSize || 0) + (a.videosSize || 0) + (a.filesSize || 0);
          return { c, info, a, tot };
        }).filter((x) => !q || x.info.name.toLowerCase().includes(q));
        filtered.sort((x, y) => ex.mediaSort === "asc" ? x.tot - y.tot : ex.mediaSort === "recent" ? (y.c.lastMsgTime || 0) - (x.c.lastMsgTime || 0) : y.tot - x.tot);
        if (!filtered.length) return '<div style="padding:18px;text-align:center;font-size:12px;color:#94a3b8">' + (rawConvs.length ? "Không tìm thấy trò chuyện phù hợp." : "Đang quét dữ liệu media các cuộc trò chuyện…") + '</div>';
        return filtered.map(({ c, info, a, tot }) => {
          const chk = !!ex.mediaSel[c.userId];
          const initChar = esc((info.name || "?").trim().charAt(0).toUpperCase());
          const avHtml = info.avatar
            ? '<img src="' + esc(info.avatar) + '" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.22);flex-shrink:0" onerror="this.style.display=\'none\'">'
            : '<span style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#2563eb,#7c3aed);display:grid;place-items:center;font-size:14px;font-weight:700;color:#fff;flex-shrink:0">' + initChar + '</span>';
          const imgs = ex.mediaPhotos[info.id] ? getConvImages(info.id) : [];
          const gridHtml = ex.mediaPhotos[info.id] ? (
            '<div style="margin-top:8px;padding:8px;border-radius:10px;background:rgba(8,12,24,.55);border:1px solid rgba(255,255,255,.08)">' +
              (imgs.length
                ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:6px">' + imgs.map((p) => '<img data-zimg="' + esc(toImgUrl(p)) + '" src="' + esc(toImgUrl(p)) + '" style="width:100%;height:54px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,.14);cursor:zoom-in" onerror="this.style.display=\'none\'">').join("") + '</div>'
                : '<div style="font-size:11px;color:#94a3b8">Chưa nạp được đường dẫn ảnh cục bộ cho hội thoại này (' + fmtSize(a.imagesSize || 0) + ' ảnh). Bấm Làm mới để quét chi tiết.</div>') +
            '</div>'
          ) : "";
          return '<div class="rb-st-row" data-mrow="' + esc(c.userId) + '" style="display:block;padding:9px 11px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)">' +
            '<div style="display:flex;align-items:center;gap:10px">' +
              '<span class="rb-st-chk' + (chk ? " on" : "") + '"></span>' + avHtml +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-size:12.5px;font-weight:600;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(info.name) + '</div>' +
                '<div style="font-size:11px;color:#94a3b8;display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">' +
                  '<b style="color:#7dd3fc">' + fmtSize(tot) + '</b>' +
                  (a.imagesSize ? '<span>Ảnh ' + fmtSize(a.imagesSize) + '</span>' : '') +
                  (a.videosSize ? '<span>Video ' + fmtSize(a.videosSize) + '</span>' : '') +
                  (a.filesSize ? '<span>File ' + fmtSize(a.filesSize) + '</span>' : '') +
                '</div>' +
              '</div>' +
              ((a.imagesSize || 0) > 0 ? '<button type="button" data-mphoto="' + esc(info.id) + '" style="padding:4px 9px;border-radius:999px;font-size:11px;font-weight:600;cursor:pointer;background:rgba(56,189,248,.16);border:1px solid rgba(125,211,252,.32);color:#bae6fd">' + (ex.mediaPhotos[info.id] ? "Ẩn ảnh" : "Xem ảnh") + '</button>' : '') +
            '</div>' + gridHtml + '</div>';
        }).join("");
      };

      const selIds = Object.keys(ex.mediaSel).filter((k) => ex.mediaSel[k]);
      const selBytes = rawConvs.reduce((acc, c) => ex.mediaSel[c.userId] ? acc + (c.amount?.imagesSize || 0) + (c.amount?.videosSize || 0) + (c.amount?.filesSize || 0) : acc, 0);
      const allSel = rawConvs.length > 0 && rawConvs.every((c) => ex.mediaSel[c.userId]);
      const delBar = ex.mediaDelConfirm ? (
        '<div style="margin-top:10px;padding:10px;border-radius:12px;background:rgba(239,68,68,.12);border:1px solid rgba(248,113,113,.35)">' +
          '<div style="font-size:12px;font-weight:600;color:#fecaca;margin-bottom:8px">Xoá media của ' + selIds.length + ' hội thoại (' + fmtSize(selBytes) + ')? Tin nhắn văn bản sẽ được giữ lại.</div>' +
          '<div style="display:flex;gap:12px;font-size:11.5px;color:#f8fafc;margin-bottom:8px">' +
            '<label><input type="checkbox" data-dopt="photo" checked> Ảnh</label>' +
            '<label><input type="checkbox" data-dopt="video" checked> Video</label>' +
            '<label><input type="checkbox" data-dopt="file" checked> File</label>' +
          '</div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="rb-st-btn-no" data-dno>Hủy</button><button type="button" class="rb-st-btn-ok" data-dyes style="background:linear-gradient(135deg,#ef4444,#dc2626)">Xác nhận xoá</button></div>' +
        '</div>'
      ) : (selIds.length ? '<div style="margin-top:8px;display:flex;justify-content:flex-end"><button type="button" class="rb-st-btn-ok" data-dopen style="background:linear-gradient(135deg,#ef4444,#dc2626)">Xoá ' + fmtSize(selBytes) + ' (' + selIds.length + ')</button></div>' : '');

      const html =
        '<div class="rb-st-sec"><div class="rb-st-box" style="padding:12px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">' +
            '<div style="display:flex;align-items:center;gap:8px">' +
              '<button type="button" class="rb-st-btn-no" data-mback style="padding:4px 10px;border-radius:999px;font-size:11.5px">← Tin nhắn media</button>' +
              '<span style="font-size:11.5px;color:#94a3b8">' + rawConvs.length + ' hội thoại</span>' +
            '</div>' +
            '<button type="button" class="rb-st-btn-no" data-mscan style="padding:4px 10px;border-radius:999px;font-size:11px">Quét lại</button>' +
          '</div>' +
          '<div style="font-size:11px;color:#94a3b8;line-height:1.4;margin-bottom:9px">Dọn dẹp tin nhắn ảnh, video, file hoặc tệp ghi âm của trò chuyện để giải phóng dung lượng trên máy. Tin nhắn văn bản của các trò chuyện này sẽ không bị xoá.</div>' +
          '<div style="display:flex;gap:8px;margin-bottom:9px">' +
            '<input class="rb-st-inp" data-msearch value="' + esc(ex.mediaSearch) + '" placeholder="Nhập tên trò chuyện" style="flex:1;margin:0">' +
            '<select class="rb-st-sel" data-msort><option value="desc"' + (ex.mediaSort === "desc" ? " selected" : "") + '>Lớn nhất</option><option value="asc"' + (ex.mediaSort === "asc" ? " selected" : "") + '>Nhỏ nhất</option><option value="recent"' + (ex.mediaSort === "recent" ? " selected" : "") + '>Mới nhất</option></select>' +
          '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 2px 8px;font-size:11.5px;color:#cbd5e1">' +
            '<span data-mall style="display:flex;align-items:center;gap:7px;cursor:pointer"><span class="rb-st-chk' + (allSel ? " on" : "") + '"></span>Chọn tất cả</span>' +
            '<span data-mhid style="display:flex;align-items:center;gap:8px;cursor:pointer">Hiển thị trò chuyện ẩn<span class="rb-st-sw' + (ex.mediaHidden ? " on" : "") + '"></span></span>' +
          '</div>' +
          '<div data-mlist style="max-height:310px;overflow-y:auto;padding-right:2px">' + renderRows() + '</div>' +
          delBar +
          (ex.zoomSrc ? '<div data-zclose style="margin-top:8px;padding:8px;border-radius:12px;background:rgba(2,6,23,.85);border:1px solid rgba(125,211,252,.35);text-align:center;cursor:pointer"><img src="' + esc(ex.zoomSrc) + '" style="max-width:100%;max-height:240px;border-radius:8px"><div style="font-size:10.5px;color:#94a3b8;margin-top:4px">Bấm để đóng ảnh xem trước</div></div>' : '') +
        '</div></div>';

      const bindRows = (card) => {
        card.querySelectorAll("[data-mrow]").forEach((row) => row.addEventListener("click", (ev) => {
          if (ev.target.closest("[data-mphoto]") || ev.target.closest("[data-zimg]")) return;
          const id = row.dataset.mrow;
          ex.mediaSel[id] = !ex.mediaSel[id];
          draw();
        }));
        card.querySelectorAll("[data-mphoto]").forEach((btn) => btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const cid = btn.dataset.mphoto;
          ex.mediaPhotos[cid] = !ex.mediaPhotos[cid];
          draw();
        }));
        card.querySelectorAll("[data-zimg]").forEach((img) => img.addEventListener("click", (ev) => {
          ev.stopPropagation();
          ex.zoomSrc = img.dataset.zimg;
          draw();
        }));
      };

      const bind = (card) => {
        bindRows(card);
        card.querySelector("[data-mback]")?.addEventListener("click", () => { ex.dataSub = "overview"; ex.mediaDelConfirm = false; ex.zoomSrc = ""; draw(); });
        card.querySelector("[data-mscan]")?.addEventListener("click", () => {
          try { resCtrl?.manualCalculate?.(); resCtrl?.calculate?.("ROUTINE"); } catch {}
          draw("Đang quét lại media trò chuyện…");
        });
        card.querySelector("[data-msearch]")?.addEventListener("input", (e) => {
          ex.mediaSearch = e.target.value;
          const listEl = card.querySelector("[data-mlist]");
          if (listEl) { listEl.innerHTML = renderRows(); bindRows(card); }
        });
        card.querySelector("[data-msort]")?.addEventListener("change", (e) => { ex.mediaSort = e.target.value; draw(); });
        card.querySelector("[data-mall]")?.addEventListener("click", () => {
          const next = !allSel;
          ex.mediaSel = {};
          if (next) rawConvs.forEach((c) => { ex.mediaSel[c.userId] = true; });
          draw();
        });
        card.querySelector("[data-mhid]")?.addEventListener("click", () => {
          ex.mediaHidden = !ex.mediaHidden;
          try { resCtrl?.toggleHidden?.(ex.mediaHidden); } catch {}
          draw();
        });
        card.querySelector("[data-zclose]")?.addEventListener("click", () => { ex.zoomSrc = ""; draw(); });
        card.querySelector("[data-dopen]")?.addEventListener("click", () => { ex.mediaDelConfirm = true; draw(); });
        card.querySelector("[data-dno]")?.addEventListener("click", () => { ex.mediaDelConfirm = false; draw(); });
        card.querySelector("[data-dyes]")?.addEventListener("click", async () => {
          if (!resCtrl?.onDelete) return flash("Chưa kết nối được bộ dọn dẹp Zalo.", true);
          const opts = {
            photo: !!card.querySelector('[data-dopt="photo"]')?.checked,
            video: !!card.querySelector('[data-dopt="video"]')?.checked,
            file: !!card.querySelector('[data-dopt="file"]')?.checked,
          };
          const ids = rawConvs.filter((c) => ex.mediaSel[c.userId]).map((c) => c.convId || c.userId);
          try {
            resCtrl.onUpdateDataBeforeDelete?.(ids, opts);
            await resCtrl.onDelete(ids, opts);
            ex.mediaSel = {}; ex.mediaDelConfirm = false;
            draw("Đã xoá dữ liệu media đã chọn.");
          } catch { flash("Xoá media thất bại.", true); }
        });
      };
      return { html, bind };
    }

    const dTot = Math.max(1, Number(disk.total) || 1), dFree = Math.max(0, Number(disk.free) || 0);
    const dUsed = Math.max(0, dTot - dFree - totalBytes);
    const pZ = Math.max(totalBytes ? 4 : 0, Math.min(25, (totalBytes / dTot) * 100));
    const pO = Math.max(5, Math.min(92 - pZ, (dUsed / dTot) * 100));
    const ts = Number(rGet("lastCalcOverview") || ov.time || Date.now());
    const nowD = new Date(ts);
    const stamp = String(nowD.getHours()).padStart(2, "0") + ":" + String(nowD.getMinutes()).padStart(2, "0") + " - " + String(nowD.getDate()).padStart(2, "0") + "/" + String(nowD.getMonth() + 1).padStart(2, "0") + "/" + nowD.getFullYear();
    const av = window.__rbAvatar || "";

    const html =
      '<div class="rb-st-sec"><div class="rb-st-box" style="padding:14px;background:linear-gradient(155deg,rgba(255,255,255,.08),rgba(56,189,248,.04));border-color:rgba(255,255,255,.15)">' +
        '<div class="rb-rm-hero" style="margin-bottom:10px;padding-bottom:10px">' +
          '<div class="rb-rm-orb"><i></i>' + (av ? '<img src="' + av + '" alt="ruaxbonz">' : '') + '</div>' +
          '<div><div class="rb-rm-htitle">Dữ liệu ruaxbonz</div><div class="rb-rm-hsub">Apple Liquid Glass · Quản lý bộ nhớ</div></div>' +
          '<span class="rb-rm-pill">Siêu gọn · An toàn</span>' +
        '</div>' +
        '<div style="font-size:26px;font-weight:800;margin-bottom:10px;background:linear-gradient(135deg,#60a5fa,#38bdf8,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent">' + fmtSize(totalBytes) + '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 11px;border-radius:10px;background:rgba(8,12,24,.5);border:1px solid rgba(255,255,255,.08);margin-bottom:9px">' +
          '<div><div style="font-size:10.5px;color:#94a3b8">Vị trí lưu trữ</div><div style="font-size:12.5px;font-weight:700;color:#f8fafc">' + esc(drvPath) + '</div></div>' +
          '<button type="button" data-dchg style="padding:5px 13px;border-radius:999px;font-size:11.5px;font-weight:600;cursor:pointer;background:rgba(56,189,248,.16);border:1px solid rgba(125,211,252,.35);color:#e0f2fe">Thay đổi</button>' +
        '</div>' +
        '<div class="rb-st-dbar"><i style="width:' + pZ.toFixed(1) + '%;background:linear-gradient(90deg,#2563eb,#38bdf8)"></i><i style="width:' + pO.toFixed(1) + '%;background:linear-gradient(90deg,#06b6d4,#67e8f9)"></i></div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#cbd5e1;margin-top:6px">' +
          '<span style="display:flex;gap:12px"><span><b style="color:#38bdf8">■</b> Zalo</span><span><b style="color:#22d3ee">■</b> Ứng dụng khác</span></span>' +
          '<span>' + fmtSize(dFree) + ' trống</span>' +
        '</div>' +
      '</div></div>' +
      '<div class="rb-st-sec"><div class="rb-st-box">' +
        '<div class="rb-st-row" data-dmedia><div style="display:flex;align-items:center;gap:10px"><span style="width:30px;height:30px;border-radius:9px;background:rgba(56,189,248,.14);border:1px solid rgba(125,211,252,.25);display:grid;place-items:center;color:#7dd3fc">🖼</span><div><div style="font-weight:600">Tin nhắn media</div><div style="font-size:10.5px;color:#94a3b8">Ảnh, video, file và tệp ghi âm lưu trên máy</div></div></div><span class="rb-st-val">' + fmtSize(mediaBytes) + chev + '</span></div>' +
        '<div class="rb-st-row" style="cursor:default"><div style="display:flex;align-items:center;gap:10px"><span style="width:30px;height:30px;border-radius:9px;background:rgba(167,139,250,.14);border:1px solid rgba(196,181,253,.25);display:grid;place-items:center;color:#c4b5fd">🗄</span><div><div style="font-weight:600">Dữ liệu khác</div><div style="font-size:10.5px;color:#94a3b8">Bộ nhớ đệm và dữ liệu vận hành ứng dụng</div></div></div><span class="rb-st-val">' + fmtSize(otherBytes) + '</span></div>' +
      '</div></div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:8px">Cập nhật lần cuối lúc ' + stamp + '. <span data-dref style="color:#38bdf8;cursor:pointer;font-weight:600">' + (ex.resRefreshing ? "Đang tính lại…" : "Làm mới") + '</span></div>';

    const bind = (card) => {
      card.querySelector("[data-dchg]")?.addEventListener("click", async () => {
        ex.dataSub = "move";
        ex.moveLoading = true;
        ex.moveOver = false;
        draw();
        try {
          const list = migCtrl?.getAvailableDrives ? await migCtrl.getAvailableDrives(totalBytes) : [];
          ex.moveDrives = Array.isArray(list) ? list : [];
        } catch { ex.moveDrives = []; }
        ex.moveLoading = false;
        draw();
      });
      card.querySelector("[data-dmedia]")?.addEventListener("click", () => {
        ex.dataSub = "media";
        draw();
        let n = 0;
        const poll = setInterval(() => {
          n++;
          if (ex.dataSub !== "media" || n > 10) return clearInterval(poll);
          if ((rGet("convs") || []).length) { draw(); clearInterval(poll); }
        }, 700);
      });
      card.querySelector("[data-dref]")?.addEventListener("click", () => {
        ex.resRefreshing = true; draw();
        try { resCtrl?.manualCalculate?.(); } catch {}
        setTimeout(() => { ex.resRefreshing = false; draw("Đã đồng bộ lại dữ liệu ruaxbonz."); }, 1400);
      });
    };
    return { html, bind };
  };
})();
