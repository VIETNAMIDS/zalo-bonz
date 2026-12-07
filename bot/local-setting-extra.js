(() => {
  window.__rbRenderSettingExtraTab = ({ tab, mod, uid, stState, flash, draw, modalMgr, idxMod }) => {
    const priv = mod("WAHU")?.default || null;
    const sk = idxMod?.SETTING_KEYS || {};
    const frMgr = mod("UiPd")?.default || null;
    const apiD = mod("dThN")?.default || null;

    if (!window.__rbExtraState) window.__rbExtraState = { blockOpen: false, blockList: null, blockLoading: false, resRefreshing: false };
    const ex = window.__rbExtraState;
    const getSet = (k) => (priv && k ? priv.getSetting(k) : 0) || 0;
    const setPriv = (k, val, label) => {
      if (!priv || !k) return flash("Chưa kết nối được Quyền riêng tư.", true);
      const next = typeof val === "boolean" ? (val ? 1 : 0) : Number(val);
      priv.updateSettings({ [k]: next }, () => {
        try { priv.setSetting(k, next); } catch {}
        draw(label || "Đã lưu cài đặt quyền riêng tư.");
      }, (err) => {
        flash(err?.rawError?.code === "ERR_NO_NETWORK" ? "Không có kết nối mạng." : "Cập nhật quyền riêng tư thất bại.", true);
        draw();
      });
    };

    const chev = '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';
    const fmtSize = (b) => {
      const n = Number(b) || 0;
      if (n >= 1073741824) return (n / 1073741824).toFixed(1).replace(/\.0$/, "") + " GB";
      if (n >= 1048576) return (n / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
      if (n >= 1024) return Math.round(n / 1024) + " KB";
      return Math.round(n) + " B";
    };

    if (tab === "privacy") {
      if (priv && !window.__rbPrivFetched) { window.__rbPrivFetched = true; try { priv.fetchSetting(); } catch {} }
      const bday = +getSet(sk.view_birthday);
      const online = !!getSet(sk.show_online_status);
      const seen = !!getSet(sk.display_seen_status);
      const msgPerm = +getSet(sk.receive_message) || 1;
      const callPerm = +getSet(sk.accept_stranger_call) || 3;
      const viaPhone = !!getSet(sk.add_friend_via_phone);
      const viaQr = !!getSet(sk.add_friend_via_qr);
      const viaGrp = !!getSet(sk.add_friend_via_group);
      const viaCard = !!getSet(sk.add_friend_via_contact);
      const viaRec = !!getSet(sk.display_on_recommend_friend);
      const rawPhone = String(frMgr?.getPhoneNumberMe?.() || stState?.user?.phoneNumber || "").replace(/^84/, "").replace(/^\+/, "");
      const phoneTxt = rawPhone ? ("+(84) " + rawPhone) : "Số điện thoại của bạn";

      let blockHtml = "";
      if (ex.blockOpen) {
        if (ex.blockLoading) blockHtml = '<div class="rb-st-form" style="color:#94a3b8;font-size:11.5px">Đang tải danh sách chặn…</div>';
        else if (!ex.blockList || !ex.blockList.length) blockHtml = '<div class="rb-st-form" style="color:#94a3b8;font-size:11.5px">Không có ai trong danh sách chặn.</div>';
        else {
          blockHtml = '<div class="rb-st-form" style="max-height:190px;overflow-y:auto">' +
            ex.blockList.map((u) => {
              const nm = String(frMgr?.getDName?.(u.userId) || u.displayName || u.zaloName || u.userId).replace(/[<>&"]/g, "");
              return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0">' +
                '<div style="display:flex;align-items:center;gap:8px;min-width:0">' +
                  (u.avatar ? '<img src="' + u.avatar + '" style="width:24px;height:24px;border-radius:50%;object-fit:cover">' : '') +
                  '<span style="font-size:12px;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + nm + '</span>' +
                '</div>' +
                '<button type="button" class="rb-st-btn-no" data-unblock="' + u.userId + '" style="padding:3px 9px;min-height:24px;font-size:11px;border-radius:7px;cursor:pointer">Bỏ chặn</button>' +
              '</div>';
            }).join("") + '</div>';
        }
      }

      const chkRow = (act, label, on) =>
        '<div class="rb-st-row" data-pchk="' + act + '" style="justify-content:flex-start;gap:10px">' +
          '<span class="rb-st-chk' + (on ? " on" : "") + '"></span><span>' + label + '</span>' +
        '</div>';

      const html =
        '<div class="rb-st-sec"><div class="rb-st-lbl">Cá nhân</div><div class="rb-st-box">' +
          '<div class="rb-st-row" style="cursor:default"><span>Hiện ngày sinh</span>' +
            '<select class="rb-st-sel" data-pbday>' +
              '<option value="0"' + (bday === 0 ? " selected" : "") + '>Không hiện</option>' +
              '<option value="2"' + (bday === 2 ? " selected" : "") + '>Hiện ngày, tháng</option>' +
              '<option value="1"' + (bday === 1 ? " selected" : "") + '>Hiện đầy đủ ngày, tháng, năm</option>' +
            '</select></div>' +
          '<div class="rb-st-row" data-ptog="show_online_status"><span>Hiển thị trạng thái truy cập</span><span class="rb-st-sw' + (online ? " on" : "") + '"></span></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Tin nhắn và cuộc gọi</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-ptog="display_seen_status"><span>Hiện trạng thái "Đã xem"</span><span class="rb-st-sw' + (seen ? " on" : "") + '"></span></div>' +
          '<div class="rb-st-row" style="cursor:default"><div><div>Cho phép nhắn tin</div><div style="font-size:10.5px;color:rgba(148,163,184,.8)">Ai được nhắn tin cho bạn</div></div>' +
            '<select class="rb-st-sel" data-pmsg><option value="1"' + (msgPerm === 1 ? " selected" : "") + '>Tất cả mọi người</option><option value="2"' + (msgPerm === 2 ? " selected" : "") + '>Bạn bè</option></select></div>' +
          '<div class="rb-st-row" style="cursor:default"><div><div>Cho phép gọi điện</div><div style="font-size:10.5px;color:rgba(148,163,184,.8)">Ai được gọi điện cho bạn</div></div>' +
            '<select class="rb-st-sel" data-pcall><option value="2"' + (callPerm === 2 ? " selected" : "") + '>Bạn bè</option><option value="4"' + (callPerm === 4 ? " selected" : "") + '>Bạn bè và người quen</option><option value="3"' + (callPerm === 3 ? " selected" : "") + '>Tất cả mọi người</option></select></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Chặn tin nhắn</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-pblock><span>Danh sách chặn</span><span class="rb-st-val">' + chev + '</span></div>' + blockHtml +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Nguồn tìm kiếm</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-ptog="add_friend_via_phone"><div><div>Cho phép người lạ tìm thấy và kết bạn qua số điện thoại</div><div style="font-weight:700;color:#f8fafc;margin-top:2px">' + phoneTxt + '</div></div><span class="rb-st-sw' + (viaPhone ? " on" : "") + '"></span></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Cho phép người lạ kết bạn</div><div class="rb-st-box">' +
          chkRow("add_friend_via_qr", "Mã QR của tôi", viaQr) +
          chkRow("add_friend_via_group", "Nhóm chung", viaGrp) +
          chkRow("add_friend_via_contact", "Danh thiếp ruaxbonz", viaCard) +
          chkRow("display_on_recommend_friend", 'Gợi ý "Có thể bạn quen"', viaRec) +
        '</div></div>';

      const bind = (card) => {
        card.querySelector("[data-pbday]")?.addEventListener("change", (e) => setPriv(sk.view_birthday, +e.target.value, "Đã cập nhật hiển thị ngày sinh."));
        card.querySelector("[data-pmsg]")?.addEventListener("change", (e) => setPriv(sk.receive_message, +e.target.value, "Đã cập nhật quyền nhắn tin."));
        card.querySelector("[data-pcall]")?.addEventListener("change", (e) => setPriv(sk.accept_stranger_call, +e.target.value, "Đã cập nhật quyền gọi điện."));
        card.querySelectorAll("[data-ptog]").forEach((el) => el.addEventListener("click", () => {
          const k = sk[el.dataset.ptog] || el.dataset.ptog;
          setPriv(k, !getSet(k), "Đã cập nhật quyền riêng tư.");
        }));
        card.querySelectorAll("[data-pchk]").forEach((el) => el.addEventListener("click", () => {
          const k = sk[el.dataset.pchk] || el.dataset.pchk;
          setPriv(k, !getSet(k), "Đã cập nhật nguồn kết bạn.");
        }));
        card.querySelector("[data-pblock]")?.addEventListener("click", () => {
          ex.blockOpen = !ex.blockOpen;
          if (ex.blockOpen && !ex.blockList && apiD?.fetchBlockedFriendList) {
            ex.blockLoading = true; draw();
            apiD.fetchBlockedFriendList().then((lst) => { ex.blockList = Array.isArray(lst) ? lst : []; ex.blockLoading = false; draw(); })
              .catch(() => { ex.blockList = []; ex.blockLoading = false; draw("Không tải được danh sách chặn.", true); });
          } else draw();
        });
        card.querySelectorAll("[data-unblock]").forEach((btn) => btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const id = btn.dataset.unblock;
          const actVal = idxMod?.UNSET_BLOCK ?? 0;
          if (!frMgr?.blockFriend) return flash("Không thể bỏ chặn lúc này.", true);
          frMgr.blockFriend(id, actVal).then(() => {
            ex.blockList = (ex.blockList || []).filter((x) => x.userId !== id);
            draw("Đã bỏ chặn người dùng.");
          }).catch(() => flash("Bỏ chặn thất bại.", true));
        }));
      };
      return { html, bind };
    }

    if (tab === "sync") {
      const qpn = mod("QPNp")?.a || null;
      const syncCtrl = qpn?.SyncMessageController || null;
      const syncSet = qpn?.SyncMessageSetting || null;
      const kpMod = mod("KP/S") || null;
      const st = syncSet?.value?.() || { hideProgress: false, dontSuggest: false };
      const canSync = Boolean(syncCtrl && kpMod && syncCtrl.canSync(kpMod.j?.MANUAL) === kpMod.a?.OK);
      const sItem = (() => { try { return syncCtrl?.getItem?.() || syncCtrl?.state || null; } catch { return null; } })();
      const scr = String(sItem?.screen || "");
      const pct = Math.max(0, Math.min(100, Number(sItem?.progress || sItem?.totalProgress || 0)));
      const syncActive = Boolean(scr && !/hidden|suggest/i.test(scr));
      const av = window.__rbAvatar || "";

      const describeSync = () => {
        if (/error/i.test(scr)) return { title: "Đồng bộ bị gián đoạn", sub: "Không thể hoàn tất đồng bộ từ điện thoại. Hãy thử lại.", act: "retry" };
        if (/success/i.test(scr)) return { title: "Đồng bộ hoàn tất", sub: "Tin nhắn của bạn đã được đồng bộ đầy đủ trên máy tính.", act: "" };
        if (/download/i.test(scr)) return { title: "Đang tải dữ liệu đồng bộ (" + Math.round(pct) + "%)", sub: "Vui lòng giữ ruaxbonz mở trong khi tải bản sao lưu.", act: "cancel" };
        if (/decrypt|progress|merge/i.test(scr)) return { title: "Đang cập nhật tin nhắn (" + Math.round(pct) + "%)", sub: "Đang giải mã và ghép tin nhắn vào hội thoại.", act: "cancel" };
        if (/waitfornetwork/i.test(scr)) return { title: "Đang chờ kết nối mạng", sub: "Kiểm tra lại Internet trên máy tính và điện thoại.", act: "cancel" };
        return { title: "Đang chuẩn bị dữ liệu từ điện thoại", sub: "Vui lòng giữ ruaxbonz mở và không tắt màn hình điện thoại.", act: "cancel" };
      };
      const syncInfo = syncActive ? describeSync() : null;
      const bannerHtml = syncInfo ? (
        '<div class="rb-st-sec"><div class="rb-st-box" style="padding:12px;background:linear-gradient(155deg,rgba(56,189,248,.12),rgba(139,92,246,.08));border-color:rgba(125,211,252,.28)">' +
          '<div style="display:flex;align-items:center;gap:11px">' +
            '<div class="rb-rm-orb" style="width:38px;height:38px"><i></i>' + (av ? '<img src="' + av + '" style="width:28px;height:28px" alt="ruaxbonz">' : '') + '</div>' +
            '<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:700;color:#f8fafc">' + syncInfo.title + '</div>' +
              '<div style="font-size:11px;color:#cbd5e1;line-height:1.4;margin-top:2px">' + syncInfo.sub + '</div>' +
              (pct > 0 ? '<div class="rb-st-dbar" style="margin-top:7px"><i style="width:' + pct + '%;background:linear-gradient(90deg,#38bdf8,#a78bfa)"></i></div>' : '') +
            '</div>' +
            (syncInfo.act === "cancel" ? '<button type="button" class="rb-st-btn-no" data-sync-cancel style="padding:4px 10px;border-radius:999px;font-size:11px">Hủy</button>'
              : syncInfo.act === "retry" ? '<button type="button" class="rb-st-btn-ok" data-sync-retry style="padding:4px 10px;border-radius:999px;font-size:11px">Thử lại</button>' : '') +
          '</div>' +
        '</div></div>'
      ) : "";

      const html =
        bannerHtml +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Đồng bộ tin nhắn từ điện thoại</div><div class="rb-st-box">' +
          '<div class="rb-st-row" style="cursor:default"><span>Đồng bộ tin nhắn</span>' +
            '<button type="button" class="rb-st-btn-ok" data-sync-now style="padding:6px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer' + (canSync ? '' : ';opacity:.45') + '">Đồng bộ ngay</button></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Gợi ý đồng bộ</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-sync-sug><span>Hiển thị gợi ý đồng bộ khi máy tính này không có đầy đủ tin nhắn.</span><span class="rb-st-sw' + (!st.dontSuggest ? " on" : "") + '"></span></div>' +
        '</div></div>' +
        '<div class="rb-st-sec"><div class="rb-st-lbl">Hiện tiến trình đồng bộ</div><div class="rb-st-box">' +
          '<div class="rb-st-row" data-sync-prg><span>Hiển thị % tiến độ cập nhật tin nhắn vào hội thoại</span><span class="rb-st-sw' + (!st.hideProgress ? " on" : "") + '"></span></div>' +
        '</div></div>';
      const bind = (card) => {
        card.querySelector("[data-sync-now]")?.addEventListener("click", () => {
          if (!syncCtrl || !kpMod) return flash("Chưa kết nối được bộ đồng bộ.", true);
          if (!canSync) return flash("Máy tính đã đồng bộ đủ hoặc chưa sẵn sàng.", true);
          syncCtrl.sync(kpMod.j.SETTING).then(() => {
            draw("Đang chuẩn bị dữ liệu từ điện thoại…");
            let k = 0;
            const iv = setInterval(() => {
              k++;
              const cur = String(syncCtrl?.getCurrentScreen?.() || "");
              if (k > 25 || /hidden/i.test(cur)) return clearInterval(iv);
              draw();
            }, 900);
          }).catch(() => flash("Không thể bắt đầu đồng bộ.", true));
        });
        card.querySelector("[data-sync-cancel]")?.addEventListener("click", () => { try { syncCtrl?.cancel?.(); } catch {} draw("Đã hủy đồng bộ."); });
        card.querySelector("[data-sync-retry]")?.addEventListener("click", () => { try { syncCtrl?.retry?.(); } catch {} draw("Đang thử đồng bộ lại…"); });
        card.querySelector("[data-sync-sug]")?.addEventListener("click", () => {
          if (!syncSet) return flash("Chưa kết nối được cấu hình đồng bộ.", true);
          syncSet.toggleDontSuggest();
          draw("Đã cập nhật gợi ý đồng bộ.");
        });
        card.querySelector("[data-sync-prg]")?.addEventListener("click", () => {
          if (!syncSet) return flash("Chưa kết nối được cấu hình đồng bộ.", true);
          syncSet.toggleHideProgress();
          draw("Đã cập nhật hiển thị tiến trình đồng bộ.");
        });
      };
      return { html, bind };
    }

    if (tab === "data" && window.__rbRenderSettingDataSub) {
      return window.__rbRenderSettingDataSub({ mod, flash, draw, ex, chev, fmtSize });
    }
    return null;
  };
})();
