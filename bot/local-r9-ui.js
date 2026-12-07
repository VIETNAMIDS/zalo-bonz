(() => {
  if (typeof window === "undefined") return;

  window.__rbOpenR9Dash = function ({ card, entries, api, state, onBackMenu, onOpenAi, onNotify, onRefreshRes }) {
    if (!card) return;
    card.classList.add("rb-r9c-wide");

    let cur = state;
    let selPresetId = "xkiro";

    function scrollBottom() {
      if (entries) entries.scrollTop = entries.scrollHeight;
    }

    function ico(key, size) {
      return window.__rbModelIcon ? window.__rbModelIcon(key, size) : "";
    }

    function draw(initMsg) {
      if (cur && cur.icons && window.__rbSyncIcons) window.__rbSyncIcons(cur.icons);
      const presets = cur.presets || [];
      const conns = cur.connections || [];
      const activeConn = conns.find((c) => c.id === cur.activeConnId) || conns[0] || null;
      const selPreset = presets.find((p) => p.id === selPresetId) || presets[0] || { id: "custom", name: "Custom API", baseUrl: "", keyPlaceholder: "Dán API Key", hint: "" };

      const presetsHtml = presets.map((p) =>
        '<button type="button" class="rb-con-pre ' + (p.id === selPreset.id ? "is-active" : "") + '" data-pre="' + p.id + '">' +
          ico(p.id, 22) +
          '<span>' + p.name.replace(" Chính hãng", "") + '</span>' +
        '</button>'
      ).join("");

      const connsHtml = conns.length
        ? conns.map((c) => {
            const isOn = activeConn && activeConn.id === c.id;
            const modCount = c.models ? c.models.length : 0;
            return (
              '<div class="rb-con-card ' + (isOn ? "is-active" : "") + '">' +
                '<div class="rb-r9-row">' +
                  '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
                    ico(c.type || c.id, 28) +
                    '<div style="min-width:0">' +
                      '<div class="rb-r9-lbl">' + c.name + (isOn ? ' <span class="rb-r9-pill is-on">Đang dùng</span>' : '') + '</div>' +
                      '<div class="rb-r9-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><code>' + c.baseUrl + '</code> · ' + modCount + ' model · ' + c.secretMasked + '</div>' +
                      (c.lastError ? '<div class="rb-r9-muted" style="color:#fca5a5">' + c.lastError + '</div>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div style="display:flex;gap:5px;flex:none">' +
                    (!isOn ? '<button type="button" class="rb-r9-btn is-primary" data-use="' + c.id + '">Dùng</button>' : '') +
                    '<button type="button" class="rb-r9-btn" data-sync="' + c.id + '">↻ Sync</button>' +
                    '<button type="button" class="rb-r9-btn is-danger" data-del="' + c.id + '">Xoá</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join("")
        : '<div class="rb-r9-box"><div class="rb-r9-muted">Chưa có kết nối nào. Chọn nền tảng bên trên (xKiro, 9Router hoặc API chính hãng), dán Key rồi bấm <b>Kết nối &amp; Lấy Model</b>.</div></div>';

      card.innerHTML =
        '<div class="rb-upd-head">' +
          '<div style="display:flex;align-items:center;gap:9px">' +
            ico(activeConn ? activeConn.type : "ai-hub", 32) +
            '<div><div class="rb-upd-title">Tài nguyên AI · Kết nối API</div><div class="rb-r9-muted">' + (cur.installDir || "") + '</div></div>' +
          '</div>' +
          '<span class="rb-r9-pill ' + (activeConn ? "is-on" : "is-warn") + '">' + (activeConn ? (activeConn.name + " · " + (activeConn.models ? activeConn.models.length : 0) + " model") : "Chưa kết nối") + '</span>' +
        '</div>' +
        '<div class="rb-con-presets">' + presetsHtml + '</div>' +
        '<div class="rb-r9-box rb-r9-col">' +
          '<div class="rb-r9-row"><div style="display:flex;align-items:center;gap:7px">' + ico(selPreset.id, 20) + '<span class="rb-r9-lbl">Nối ' + selPreset.name + '</span></div><span class="rb-r9-muted">' + (selPreset.hint || "") + '</span></div>' +
          '<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:7px">' +
            '<input class="rb-r9-inp" data-cname value="' + selPreset.name.replace(/"/g, "&quot;") + '" placeholder="Tên gợi nhớ">' +
            '<input class="rb-r9-inp" data-cbase value="' + (selPreset.baseUrl || "").replace(/"/g, "&quot;") + '" placeholder="Base URL (VD: https://api.xkiro.com/v1)">' +
          '</div>' +
          '<div class="rb-r9-row">' +
            '<input class="rb-r9-inp" type="password" data-ckey placeholder="' + (selPreset.keyPlaceholder || "API Key").replace(/"/g, "&quot;") + '" style="flex:1">' +
            '<button type="button" class="rb-r9-btn is-primary" data-csave>Kết nối &amp; Lấy Model</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-r9-stat" data-stat>' + (initMsg || "") + '</div>' +
        '<div class="rb-con-list">' + connsHtml + '</div>' +
        '<div class="rb-back-row" style="gap:7px;flex-wrap:wrap">' +
          '<button type="button" class="rb-r9-btn is-primary" data-goai ' + (conns.length ? "" : "disabled") + '>Mở Chat AI (/ai)</button>' +
          '<button type="button" class="rb-r9-btn" data-upd>Cập nhật Icon</button>' +
          '<button type="button" class="rb-r9-btn is-danger" data-uninst>Gỡ</button>' +
          '<button type="button" class="rb-back-btn" data-back style="margin-left:auto">← Quay trở về</button>' +
        '</div>';

      const stat = card.querySelector("[data-stat]");
      const setStat = (m) => { stat.textContent = m || ""; };

      for (const pb of card.querySelectorAll("[data-pre]")) {
        pb.onclick = () => { selPresetId = pb.getAttribute("data-pre"); draw(); };
      }

      card.querySelector("[data-csave]").onclick = async (ev) => {
        const name = card.querySelector("[data-cname]").value.trim() || selPreset.name;
        const baseUrl = card.querySelector("[data-cbase]").value.trim();
        const secret = card.querySelector("[data-ckey]").value.trim();
        if (!baseUrl) return setStat("Hãy nhập Base URL của nền tảng.");
        ev.target.disabled = true;
        setStat("Đang kết nối & kéo danh sách model từ " + name + "...");
        const r = await api.saveConnection({ type: selPreset.id, name, baseUrl, format: selPreset.format, secret }).catch((e) => ({ ok: false, error: String(e) }));
        if (!r || !r.ok) { ev.target.disabled = false; return setStat("Lỗi: " + (r && r.error ? r.error : "Không kết nối được")); }
        cur = r;
        const msg = r.syncErr ? ("Đã lưu " + name + " (dùng model mặc định · Sync báo: " + r.syncErr + ")") : ("Đã kết nối " + name + " thành công!");
        draw(msg);
      };

      for (const b of card.querySelectorAll("[data-use]")) {
        b.onclick = async () => {
          const r = await api.setActive({ connId: b.getAttribute("data-use") });
          if (r && r.ok) { cur = r; draw("Đã chuyển sang kết nối đang chọn."); }
        };
      }
      for (const b of card.querySelectorAll("[data-sync]")) {
        b.onclick = async () => {
          b.disabled = true;
          setStat("Đang đồng bộ danh sách model thật...");
          const r = await api.syncConnection(b.getAttribute("data-sync")).catch((e) => ({ ok: false, error: String(e) }));
          if (r && r.ok) { cur = r; draw("Đã đồng bộ " + r.syncedCount + " model!"); }
          else { b.disabled = false; setStat("Sync lỗi: " + (r && r.error ? r.error : "")); }
        };
      }
      for (const b of card.querySelectorAll("[data-del]")) {
        b.onclick = async () => {
          const r = await api.removeConnection(b.getAttribute("data-del"));
          if (r && r.ok) { cur = r; draw("Đã xoá kết nối."); }
        };
      }

      card.querySelector("[data-goai]").onclick = () => { if (onOpenAi) onOpenAi(); };
      card.querySelector("[data-back]").onclick = () => { card.classList.remove("rb-r9c-wide"); if (onBackMenu) onBackMenu(); };
      card.querySelector("[data-upd]").onclick = async (ev) => {
        ev.target.disabled = true;
        setStat("Đang cập nhật thư mục model/ & iconapp/...");
        const r = await api.update().catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) { cur = r; draw("Đã cập nhật iconapp & connector mới nhất!"); }
        else { ev.target.disabled = false; setStat("Lỗi cập nhật: " + (r && r.error ? r.error : "")); }
      };
      card.querySelector("[data-uninst]").onclick = async (ev) => {
        if (!ev.target.dataset.ok) { ev.target.dataset.ok = "1"; ev.target.textContent = "Xác nhận gỡ?"; return; }
        ev.target.disabled = true;
        const r = await api.uninstall({ wipeDb: false }).catch((e) => ({ ok: false, error: String(e) }));
        if (r && r.ok) {
          if (onNotify) onNotify("Đã gỡ bộ kết nối AI");
          if (onRefreshRes) onRefreshRes();
        } else {
          ev.target.disabled = false;
          setStat("Lỗi gỡ: " + (r && r.error ? r.error : ""));
        }
      };
      scrollBottom();
    }

    draw();
  };

  window.__rbOpenR9Panel = (opts) => window.__rbOpenR9Dash(opts);
})();
