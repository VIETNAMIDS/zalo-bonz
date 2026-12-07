(() => {
  window.__rbRenderSettingMoreSub = ({ tab, mod, uid, flash, draw, modalMgr, idxMod, chev }) => {
    const cfg = mod("Enw1")?.g || null;
    const enw = mod("Enw1") || null;
    const thMod = mod("B5Cg") || null;
    const ntMod = mod("Iawr")?.a || null;
    const callDev = mod("OU7N")?.c || null;
    const plugMod = mod("TsEa") || null;
    const bus = mod("Ydol")?.default || null;
    const act = mod("97kL")?.GeneralActions || {};
    const pinMod = mod("EFQ6")?.a || null;
    const arcMod = mod("FEfs")?.a || null;
    const fpFn = mod("vXRA")?.a || null;
    const strMod = mod("Dprd")?.default || null;
    const esc = (s) => String(s || "").replace(/[<>&"]/g, "");

    if (!window.__rbMoreState) window.__rbMoreState = { filesPath: null, devs: null, devsLoading: false };
    const ms = window.__rbMoreState;

    if (tab === "appearance") {
      const tsObj = (() => { try { return thMod?.h?.getThemeSetting?.() || {}; } catch { return {}; } })();
      const opt = tsObj.theme_setting ?? thMod?.f?.DARK ?? "dark";
      const isDark = (tsObj.theme ?? opt) === (thMod?.e?.DARK ?? "dark");
      const avBg = cfg ? !!cfg.useChatBg(uid) : false;
      const card = (id, label, imgSrc, sel) =>
        '<button type="button" class="rb-st-pcard' + (sel ? " on" : "") + '" data-th="' + id + '">' +
          '<img src="' + imgSrc + '" alt="' + label + '" style="width:100%;height:62px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,.12)">' +
          '<div style="display:flex;align-items:center;gap:6px"><span class="rb-st-radio' + (sel ? " on" : "") + '" style="width:14px;height:14px"></span><span>' + label + '</span></div>' +
        '</button>';
      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Cài đặt giao diện <span style="font-size:10px;padding:1px 6px;border-radius:999px;background:#0a84ff;color:#fff;margin-left:4px">Beta</span></div>' +
          '<div class="rb-st-pcards">' +
            card("LIGHT", "Sáng", "assets/light.971f4ed6a350aa2d52743a7cda9f94f1.png", opt === thMod?.f?.LIGHT || String(opt).toLowerCase() === "light") +
            card("DARK", "Tối", "assets/dark.06d9ce7a4e9445589529b655f61a11d8.png", opt === thMod?.f?.DARK || String(opt).toLowerCase() === "dark") +
            card("SYSTEM", "Hệ Thống", "assets/system.01a73b355a7f74fef2358233cea385ea.png", opt === thMod?.f?.SYSTEM || String(opt).toLowerCase() === "system") +
          '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Hình nền chat</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-avbg style="' + (isDark ? "opacity:.45;cursor:not-allowed" : "") + '">' +
            '<span>Sử dụng Avatar làm hình nền</span><span class="rb-st-sw' + (!isDark && avBg ? " on" : "") + '"></span>' +
          '</div>' +
        '</div></div>';
      const bind = (root) => {
        root.querySelectorAll("[data-th]").forEach((b) => b.addEventListener("click", () => {
          const val = thMod?.f?.[b.dataset.th] ?? b.dataset.th.toLowerCase();
          if (!thMod?.h?.updateThemeSetting) return flash("Chưa kết nối được bộ giao diện.", true);
          try { thMod.h.updateThemeSetting(val); draw("Đã cập nhật chế độ giao diện."); } catch { flash("Không đổi được giao diện.", true); }
        }));
        root.querySelector("[data-avbg]")?.addEventListener("click", () => {
          if (isDark) return flash("Chế độ Tối đang khóa tính năng hình nền Avatar.", true);
          const next = !cfg.useChatBg(uid);
          try { cfg.setUseChatBg(uid, next); bus?.send?.(act.CHANGE_BG_CHAT, next); draw(); } catch {}
        });
      };
      return { html, bind };
    }

    if (tab === "notifications") {
      const notiOn = Boolean(ntMod ? (ntMod.isEnabled(uid) && ntMod.getPermissionNotifyLevel?.() === "granted") : true);
      const sndOn = cfg ? !!cfg.isSetSound(uid) : true;
      const laptopSvg = (active, hasPopup) => {
        const st = active ? "#38bdf8" : "rgba(148,163,184,.42)";
        const fill = active ? "rgba(15,23,42,.88)" : "rgba(15,23,42,.45)";
        const pop = hasPopup
          ? '<rect x="47" y="40" width="49" height="19" rx="2.5" fill="' + (active ? "#0a84ff" : "rgba(148,163,184,.35)") + '"/>' +
            '<rect x="50" y="43" width="9" height="4" rx="1" fill="' + (active ? "#bae6fd" : "rgba(255,255,255,.35)") + '"/>' +
            '<rect x="50" y="49" width="36" height="6" rx="1.2" fill="' + (active ? "#bae6fd" : "rgba(255,255,255,.35)") + '"/>'
          : "";
        return '<svg viewBox="0 0 108 78" width="108" height="74" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M6.5 5C6.5 2.8 8.3 1 10.5 1H97.5C99.7 1 101.5 2.8 101.5 5V66H6.5V5Z" fill="' + fill + '" stroke="' + st + '" stroke-width="2"/>' +
          '<path d="M2.5 65H105.5C106.05 65 106.5 65.45 106.5 66V69C106.5 72.87 103.37 76 99.5 76H8.5C4.63 76 1.5 72.87 1.5 69V66C1.5 65.45 1.95 65 2.5 65Z" fill="' + fill + '" stroke="' + st + '" stroke-width="2"/>' +
          pop + '</svg>';
      };
      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Cài đặt thông báo</div>' +
          '<div class="rb-st-sub">Nhận được thông báo mỗi khi có tin nhắn mới</div>' +
          '<div class="rb-st-pcards" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
            '<button type="button" class="rb-st-pcard' + (notiOn ? " on" : "") + '" data-nt="1">' + laptopSvg(notiOn, true) + '<div style="display:flex;align-items:center;gap:6px"><span class="rb-st-radio' + (notiOn ? " on" : "") + '" style="width:14px;height:14px"></span><span>Bật</span></div></button>' +
            '<button type="button" class="rb-st-pcard' + (!notiOn ? " on" : "") + '" data-nt="0">' + laptopSvg(!notiOn, false) + '<div style="display:flex;align-items:center;gap:6px"><span class="rb-st-radio' + (!notiOn ? " on" : "") + '" style="width:14px;height:14px"></span><span>Tắt</span></div></button>' +
          '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Âm thanh thông báo</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-snd><span>Phát âm thanh khi có tin nhắn &amp; thông báo mới</span><span class="rb-st-sw' + (sndOn ? " on" : "") + '"></span></div>' +
        '</div></div>';
      const bind = (root) => {
        root.querySelectorAll("[data-nt]").forEach((b) => b.addEventListener("click", () => {
          const on = b.dataset.nt === "1";
          if (!ntMod) return flash("Chưa kết nối được cài đặt thông báo.", true);
          try {
            ntMod.setEnabled(uid, on ? 1 : 0);
            try { cfg?.setSound?.(uid, on ? 1 : 0); } catch {}
            if (on && ntMod.getPermissionNotifyLevel?.() !== "granted") ntMod.requestPermissionNotify?.(() => draw());
            draw(on ? "Đã bật thông báo tin nhắn." : "Đã tắt thông báo tin nhắn.");
          } catch { flash("Không cập nhật được thông báo.", true); }
        }));
        root.querySelector("[data-snd]")?.addEventListener("click", () => {
          const next = !cfg?.isSetSound?.(uid);
          try { cfg.setSound(uid, next ? 1 : 0); draw(next ? "Đã bật âm thanh thông báo." : "Đã tắt âm thanh thông báo."); } catch {}
        });
      };
      return { html, bind };
    }

    if (tab === "messages") {
      if (ms.filesPath === null && fpFn) {
        ms.filesPath = "";
        fpFn().then((p) => { if (p) { ms.filesPath = p; draw(); } }).catch(() => {});
      }
      const dblReply = cfg ? !!cfg.getFlagForCurrentUser(uid, enw.c, 1) : true;
      const autoDl = cfg ? !!cfg.getEnableAutoDownload(uid) : true;
      const thumb = cfg ? !!cfg.getEnableFileThumbnail(uid) : true;
      const typing = cfg ? !!cfg.getConfigShowTypingTabMsg(uid) : true;
      const muteVid = cfg ? !cfg.getVideoInlineSound(uid) : true;
      const arcOn = arcMod ? !!arcMod.getEnableArchivedChat?.() : false;
      const excel = cfg ? Number(cfg.getConfigCopyExcelMode(uid) ?? 0) : 0;
      const hasPin = pinMod ? !!pinMod.getPIN?.() : false;
      const rawPath = ms.filesPath || "Zalo Received Files";
      const shortPath = strMod?.getShortenPath ? strMod.getShortenPath(rawPath, 28) : rawPath;
      const openNativeMsg = () => modalMgr?.openModal?.({ windowId: "1", name: idxMod?.ModalIdentitiesDefine?.SETTINGS, params: { data: { tab: "MESSAGES" } }, forceCloseAll: true });

      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Tiện ích trò chuyện</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-mnat><span>Tin nhắn nhanh &amp; Trả lời tự động</span><span class="rb-st-val">Thiết lập ' + chev + '</span></div>' +
          '<div class="rb-st-row" data-mnat><span>Mã PIN ẩn trò chuyện</span><span class="rb-st-val">' + (hasPin ? "Đang bật" : "Đã tắt") + chev + '</span></div>' +
          '<div class="rb-st-row" data-arc><span>Chia mục Ưu tiên và Khác</span><span class="rb-st-sw' + (arcOn ? " on" : "") + '"></span></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">File được lưu tại thư mục</div><div class="rb-st-box">' +
          '<div class="rb-st-row" style="cursor:default"><span style="color:#38bdf8;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-fdir>' + esc(shortPath) + '</span>' +
            '<button type="button" class="rb-st-btn-no" data-fchg style="padding:4px 12px;border-radius:999px;font-size:11.5px;cursor:pointer">Thay đổi</button></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Hiển thị nội dung file Excel</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-ex="1"><span>Dạng hình</span><span class="rb-st-radio' + (excel === 1 ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ex="2"><span>Dạng chữ</span><span class="rb-st-radio' + (excel === 2 ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ex="0"><span>Luôn hỏi</span><span class="rb-st-radio' + (excel === 0 ? " on" : "") + '"></span></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Cài đặt khác</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-mt="dbl"><span>Bấm đúp vào vùng cạnh tin nhắn để trả lời</span><span class="rb-st-sw' + (dblReply ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-mt="dl"><span>Tự động tải trước Ảnh/File/Video/Tin nhắn thoại dưới 30MB</span><span class="rb-st-sw' + (autoDl ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-mt="th"><span>Hiển thị hình thu nhỏ (Thumbnail) của File</span><span class="rb-st-sw' + (thumb ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-mt="ty"><span>Bạn sẽ thấy bạn bè bạn đang soạn tin nhắn</span><span class="rb-st-sw' + (typing ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-mt="mv"><span>Tắt tiếng video trong cửa sổ chat</span><span class="rb-st-sw' + (muteVid ? " on" : "") + '"></span></div>' +
        '</div></div>';
      const bind = (root) => {
        root.querySelectorAll("[data-mnat]").forEach((r) => r.addEventListener("click", openNativeMsg));
        root.querySelector("[data-arc]")?.addEventListener("click", () => {
          if (!arcMod?.setEnableArchivedChat) return flash("Chưa kết nối được thiết lập phân mục.", true);
          arcMod.setEnableArchivedChat(!arcOn, () => draw("Đã cập nhật phân mục Ưu tiên và Khác."));
          draw();
        });
        root.querySelector("[data-fchg]")?.addEventListener("click", () => {
          if (!window.$zwindow?.showOpenDialog) return openNativeMsg();
          window.$zwindow.showOpenDialog({ title: "Save", buttonLabel: "Select Folder", defaultPath: ms.filesPath || "", properties: ["openDirectory"] }).then((r) => {
            const p = r?.filePaths?.[0];
            if (!p) return;
            const sep = p.endsWith("\\") || p.endsWith("/") ? "" : "\\";
            cfg?.setFilesPath?.(p + sep);
            ms.filesPath = p + sep;
            draw("Đã đổi thư mục lưu file.");
          }).catch(() => flash("Không đổi được thư mục.", true));
        });
        root.querySelectorAll("[data-ex]").forEach((r) => r.addEventListener("click", () => {
          cfg?.setConfigCopyExcelMode?.(uid, +r.dataset.ex);
          draw("Đã lưu định dạng dán Excel.");
        }));
        root.querySelectorAll("[data-mt]").forEach((r) => r.addEventListener("click", () => {
          const k = r.dataset.mt;
          if (k === "dbl") { cfg?.setFlagForCurrentUser(uid, enw.c, !dblReply); bus?.send?.(act.SETTING_CHANGED, !dblReply); }
          else if (k === "dl") cfg?.setEnableAutoDownload(uid, !autoDl);
          else if (k === "th") cfg?.setEnableFileThumbnail(uid, !thumb);
          else if (k === "ty") { cfg?.setConfigTypingTabMsg(uid, !typing); bus?.send?.(act.CHANGE_STATUS_SHOW_TYPING, !typing); }
          else if (k === "mv") { cfg?.setVideoInlineSound(uid, muteVid); bus?.send?.(act.VIDEO_INLINE_SOUND_ON, muteVid); }
          draw("Đã lưu cài đặt tin nhắn.");
        }));
      };
      return { html, bind };
    }

    if (tab === "calls") {
      if (!ms.devs && !ms.devsLoading && callDev?.getDeviceList) {
        ms.devsLoading = true;
        callDev.getDeviceList().then((d) => { ms.devs = d || {}; ms.devsLoading = false; draw(); }).catch(() => { ms.devs = {}; ms.devsLoading = false; });
      }
      const nCall = cfg ? !!cfg.getSettingNotifyCall() : true;
      const adv = cfg?.getCallAdvancedSettings?.(uid, ["receiveCallWhileNoMicrophoneDetected", "receiveCallWhileNoSpeakerDetected"], { useDefaultValue: true }) || {};
      const noMicBlock = !adv.receiveCallWhileNoMicrophoneDetected;
      const noSpkBlock = !adv.receiveCallWhileNoSpeakerDetected;
      const d = ms.devs || {};
      const mkOpts = (arr, curObj, isAuto) => {
        const list = [{ id: "__auto__", name: "Thiết bị mặc định" }, ...(Array.isArray(arr) ? arr : [])];
        const curId = isAuto ? "__auto__" : (curObj?.id || list[0]?.id || "__auto__");
        return list.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === curId ? " selected" : "") + '>' + esc(x.name || x.id) + '</option>').join("");
      };
      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Thông báo cuộc gọi</div>' +
          '<div class="rb-st-sub">Khi tắt, tất cả cuộc gọi đến sẽ không hiển thị trên ruaxbonz PC.</div>' +
          '<div class="rb-st-box"><div class="rb-st-row" data-cnoti><span>Thông báo cuộc gọi đến trên ruaxbonz PC</span><span class="rb-st-sw' + (nCall ? " on" : "") + '"></span></div></div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Đầu vào âm thanh</div><div class="rb-st-box" style="padding:10px 12px">' +
          '<select class="rb-st-sel" data-cmic style="width:100%;margin-bottom:8px">' + mkOpts(d.otherAudInputDevice, d.defaultAudInputDevice, d.autoAudioInput) + '</select>' +
          '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:#cbd5e1;cursor:pointer" data-cblock="mic"><span class="rb-st-chk' + (noMicBlock ? " on" : "") + '"></span>Không nhận cuộc gọi trên thiết bị này khi thiếu micro</div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Loa / Tai nghe</div><div class="rb-st-box" style="padding:10px 12px">' +
          '<select class="rb-st-sel" data-cspk style="width:100%;margin-bottom:8px">' + mkOpts(d.otherAudOutputDevice, d.defaultAudOutputDevice, d.autoAudioOutput) + '</select>' +
          '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:#cbd5e1;cursor:pointer" data-cblock="spk"><span class="rb-st-chk' + (noSpkBlock ? " on" : "") + '"></span>Không nhận cuộc gọi trên thiết bị này khi thiếu loa hoặc tai nghe</div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Camera</div><div class="rb-st-box" style="padding:10px 12px">' +
          '<select class="rb-st-sel" data-ccam style="width:100%">' + mkOpts(d.otherVidDevice, d.defaultVidDevice, false) + '</select>' +
        '</div></div>';
      const bind = (root) => {
        root.querySelector("[data-cnoti]")?.addEventListener("click", () => { cfg?.setSettingNotifyCall?.(!nCall); draw(); });
        root.querySelector('[data-cblock="mic"]')?.addEventListener("click", () => {
          cfg?.setCallAdvancedSettings?.(uid, { receiveCallWhileNoMicrophoneDetected: !adv.receiveCallWhileNoMicrophoneDetected });
          callDev?.updateAdvancedOptions?.(uid); draw();
        });
        root.querySelector('[data-cblock="spk"]')?.addEventListener("click", () => {
          cfg?.setCallAdvancedSettings?.(uid, { receiveCallWhileNoSpeakerDetected: !adv.receiveCallWhileNoSpeakerDetected });
          callDev?.updateAdvancedOptions?.(uid); draw();
        });
        const saveDev = (sel, keyId, autoKey, arr) => {
          const v = sel.value;
          if (v === "__auto__" && autoKey) cfg?.setDevicesSettings?.(uid, autoKey, true);
          else {
            if (autoKey) cfg?.setDevicesSettings?.(uid, autoKey, false);
            const obj = (arr || []).find((x) => x.id === v);
            if (obj) cfg?.setDevicesSettings?.(uid, keyId, JSON.stringify({ id: obj.id, name: obj.name, guid: obj.guid }));
          }
          callDev?.updateDeviceList?.(); ms.devs = null; draw("Đã lưu thiết bị cuộc gọi.");
        };
        root.querySelector("[data-cmic]")?.addEventListener("change", (e) => saveDev(e.target, enw?.d?.audioInput, enw?.d?.autoAudioInput, d.otherAudInputDevice));
        root.querySelector("[data-cspk]")?.addEventListener("change", (e) => saveDev(e.target, enw?.d?.audioOutput, enw?.d?.autoAudioOutput, d.otherAudOutputDevice));
        root.querySelector("[data-ccam]")?.addEventListener("change", (e) => saveDev(e.target, enw?.d?.videoInput, null, d.otherVidDevice));
      };
      return { html, bind };
    }

    if (tab === "utilities") {
      const sWith = cfg ? String(cfg.getScreenshotShortcut(uid) || "CommandOrControl+Alt+S") : "CommandOrControl+Alt+S";
      const sNo = cfg ? String(cfg.getScreenshotShortcutWithoutZalo(uid) || "CommandOrControl+Alt+A") : "CommandOrControl+Alt+A";
      const stkSug = cfg ? !!cfg.getFlagForCurrentUser(uid, enw.e, 1) : true;
      const lnkSug = cfg ? !!cfg.getFlagForCurrentUser(uid, enw.a, 1) : true;
      const menSug = cfg ? !!cfg.getShowSuggestMentions(uid) : true;
      const gifOn = plugMod?.g && plugMod?.b ? !!plugMod.g.isEnabled(plugMod.b.GIF) : true;
      const fStkOn = plugMod?.g && plugMod?.b ? !!plugMod.g.isEnabled(plugMod.b.STICKER) : true;

      const parseHk = (s) => {
        const parts = s.split("+");
        return { c: s.includes("CommandOrControl"), a: s.includes("Alt"), s: s.includes("Shift"), k: parts[parts.length - 1] || "S" };
      };
      const hkRow = (tag, title, raw) => {
        const p = parseHk(raw);
        return '<div style="padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.06)">' +
          '<div style="font-size:11.5px;color:#cbd5e1;margin-bottom:7px">' + title + '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
            '<span class="rb-st-kchip' + (p.c ? " on" : "") + '" data-hk="' + tag + '" data-mod="c">Ctrl</span>' +
            '<span class="rb-st-kchip' + (p.a ? " on" : "") + '" data-hk="' + tag + '" data-mod="a">Alt</span>' +
            '<span class="rb-st-kchip' + (p.s ? " on" : "") + '" data-hk="' + tag + '" data-mod="s">Shift</span>' +
            '<input class="rb-st-inp" data-hkkey="' + tag + '" value="' + esc(p.k) + '" maxlength="1" style="width:46px;text-align:center;font-weight:700;margin:0">' +
          '</div></div>';
      };

      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Phím tắt chụp màn hình</div><div class="rb-st-box">' +
          hkRow("1", "Chụp màn hình kèm với cửa sổ ruaxbonz", sWith) +
          hkRow("0", "Chụp màn hình KHÔNG kèm cửa sổ ruaxbonz", sNo) +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Gợi ý thông minh &amp; Tìm nhanh @</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-ut="stk"><span>Gợi ý Sticker theo nội dung đang soạn</span><span class="rb-st-sw' + (stkSug ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ut="lnk"><span>Gợi ý gửi Link khi copy vào ô soạn tin nhắn</span><span class="rb-st-sw' + (lnkSug ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ut="men"><span>@ Gợi ý nhắc tên theo nội dung đang soạn</span><span class="rb-st-sw' + (menSug ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ut="gif"><span>@ Tìm GIF từ Tenor</span><span class="rb-st-sw' + (gifOn ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" data-ut="fstk"><span>@ Tìm sticker</span><span class="rb-st-sw' + (fStkOn ? " on" : "") + '"></span></div>' +
        '</div></div>';
      const bind = (root) => {
        const applyHk = (isWith, p) => {
          if (!p.c && !p.a && !p.s) return;
          const combo = (p.c ? "CommandOrControl+" : "") + (p.a ? "Alt+" : "") + (p.s ? "Shift+" : "") + p.k.toUpperCase();
          window.$zconfig?.updateScreenshotShortcut?.(combo, isWith);
          draw("Đã cập nhật phím tắt: " + combo.replace("CommandOrControl", "Ctrl"));
        };
        root.querySelectorAll("[data-hk]").forEach((ch) => ch.addEventListener("click", () => {
          const isW = ch.dataset.hk === "1";
          const p = parseHk(isW ? sWith : sNo);
          p[ch.dataset.mod] = !p[ch.dataset.mod];
          applyHk(isW, p);
        }));
        root.querySelectorAll("[data-hkkey]").forEach((inp) => inp.addEventListener("keyup", (e) => {
          if (!/^[a-zA-Z0-9]$/.test(e.key)) return;
          const isW = inp.dataset.hkkey === "1";
          const p = parseHk(isW ? sWith : sNo);
          p.k = e.key.toUpperCase();
          applyHk(isW, p);
        }));
        root.querySelectorAll("[data-ut]").forEach((r) => r.addEventListener("click", () => {
          const k = r.dataset.ut;
          if (k === "stk") { cfg?.setFlagForCurrentUser(uid, enw.e, !stkSug); bus?.send?.(act.SETTING_CHANGED, !stkSug); }
          else if (k === "lnk") cfg?.setFlagForCurrentUser(uid, enw.a, !lnkSug);
          else if (k === "men") { cfg?.setShowSuggestMentions(uid, !menSug); bus?.send?.(act.SHOW_SUGGEST_MENTIONS, { data: !menSug }); }
          else if (k === "gif") { plugMod?.g?.setEnable(plugMod.b.GIF, !gifOn); bus?.send?.(act.SETTING_CHANGED, {}); }
          else if (k === "fstk") { plugMod?.g?.setEnable(plugMod.b.STICKER, !fStkOn); bus?.send?.(act.SETTING_CHANGED, {}); }
          draw("Đã lưu cài đặt tiện ích.");
        }));
      };
      return { html, bind };
    }
    return null;
  };
})();
