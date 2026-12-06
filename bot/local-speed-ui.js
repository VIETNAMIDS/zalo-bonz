(() => {
  window.__rbInitSpeedUi = function ({ addMessage, entries }) {
    let running = false;
    const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");

    function 评估网速(downMbps, pingMs) {
      if (downMbps >= 100 && pingMs <= 45) return { txt: "Siêu nhanh", ok: true };
      if (downMbps >= 40 && pingMs <= 80) return { txt: "Mượt · Ổn định", ok: true };
      if (downMbps >= 15) return { txt: "Trung bình", ok: false };
      return { txt: "Hơi chậm", ok: false };
    }

    async function 运行测速(existingCard) {
      if (running) return;
      const api = window.rbUpdater;
      let card = existingCard;
      if (!card) {
        const b = addMessage("");
        card = document.createElement("div");
        card.className = "rb-sys-card";
        b.replaceChildren(card);
      }
      if (!api || typeof api.runSpeedtest !== "function") {
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Đo tốc độ mạng</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối đo mạng (rbUpdater). Hãy khởi động lại Zalo.</div>';
        entries.scrollTop = entries.scrollHeight;
        return;
      }
      running = true;
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">ruaxbonz · Kiểm tra tốc độ mạng</span><span class="rb-upd-badge" data-new="1"><i></i>Đang đo…</span></div>' +
        '<div class="rb-upd-prog-box">' +
          '<div class="rb-upd-prog-top"><div style="display:flex;align-items:center;gap:8px"><span class="rb-upd-spin"></span><span class="rb-upd-step" data-sstep>Đang kết nối máy chủ Cloudflare…</span></div><span class="rb-upd-pct" data-spct>5%</span></div>' +
          '<div class="rb-upd-track"><div class="rb-upd-bar" data-sbar style="width:5%"></div></div>' +
        '</div>' +
        '<div class="rb-sys-grid">' +
          '<div class="rb-sys-item"><span>Tải xuống (Download)</span><strong data-sd>-- Mbps</strong></div>' +
          '<div class="rb-sys-item"><span>Tải lên (Upload)</span><strong data-su>-- Mbps</strong></div>' +
          '<div class="rb-sys-item"><span>Ping</span><strong data-sp>-- ms</strong></div>' +
          '<div class="rb-sys-item"><span>Độ trễ (Jitter)</span><strong data-sj>-- ms</strong></div>' +
        '</div>';
      entries.scrollTop = entries.scrollHeight;

      const stepEl = card.querySelector("[data-sstep]");
      const pctEl = card.querySelector("[data-spct]");
      const barEl = card.querySelector("[data-sbar]");
      const dEl = card.querySelector("[data-sd]");
      const uEl = card.querySelector("[data-su]");
      const pEl = card.querySelector("[data-sp]");
      const jEl = card.querySelector("[data-sj]");

      const unsub = typeof api.onSpeedProgress === "function"
        ? api.onSpeedProgress((info) => {
            const pct = Math.max(0, Math.min(100, Number(info && info.pct) || 0));
            if (pctEl) pctEl.textContent = pct + "%";
            if (barEl) barEl.style.width = pct + "%";
            if (stepEl && info && info.label) stepEl.textContent = info.label;
            if (dEl && info && info.downMbps != null) dEl.textContent = info.downMbps + " Mbps";
            if (uEl && info && info.upMbps != null) uEl.textContent = info.upMbps + " Mbps";
            if (pEl && info && info.pingMs != null) pEl.textContent = info.pingMs + " ms";
            if (jEl && info && info.jitterMs != null) jEl.textContent = info.jitterMs + " ms";
            entries.scrollTop = entries.scrollHeight;
          })
        : () => {};

      try {
        const res = await api.runSpeedtest();
        if (!res || !res.ok) {
          card.innerHTML =
            '<div class="rb-upd-head"><span class="rb-upd-title">Đo tốc độ mạng thất bại</span></div>' +
            '<div class="rb-upd-ask">Lỗi: ' + esc(res && res.error ? res.error : "Không kết nối được máy chủ đo mạng") + '</div>';
          return;
        }
        const grade = 评估网速(res.downMbps, res.pingMs);
        const netMeta = [res.isp, res.ip, res.loc].filter(Boolean).join(" · ");
        card.innerHTML =
          '<div class="rb-upd-head">' +
            '<span class="rb-upd-title">ruaxbonz · Kết quả Speedtest</span>' +
            '<span class="rb-upd-badge" data-new="' + (grade.ok ? "0" : "1") + '"><i></i>' + grade.txt + '</span>' +
          '</div>' +
          '<div class="rb-sys-grid">' +
            '<div class="rb-sys-item"><span>Tải xuống (Download)</span><strong style="font-size:17px;color:#38bdf8">' + esc(res.downMbps) + ' Mbps</strong></div>' +
            '<div class="rb-sys-item"><span>Tải lên (Upload)</span><strong style="font-size:17px;color:#a78bfa">' + esc(res.upMbps) + ' Mbps</strong></div>' +
            '<div class="rb-sys-item"><span>Ping</span><strong style="color:#30d158">' + esc(res.pingMs) + ' ms</strong></div>' +
            '<div class="rb-sys-item"><span>Độ trễ (Jitter)</span><strong>' + esc(res.jitterMs) + ' ms</strong></div>' +
            (netMeta ? '<div class="rb-sys-item full"><span>Nhà mạng & IP Public</span><strong>' + esc(netMeta) + '</strong></div>' : '') +
          '</div>' +
          '<div class="rb-upd-actions"><button type="button" class="rb-upd-yes" data-retry>Đo lại tốc độ mạng</button></div>';
        const retryBtn = card.querySelector("[data-retry]");
        if (retryBtn) retryBtn.onclick = () => 运行测速(card);
      } catch (err) {
        card.innerHTML =
          '<div class="rb-upd-head"><span class="rb-upd-title">Lỗi đo tốc độ mạng</span></div>' +
          '<div class="rb-upd-ask">' + esc(err && err.message ? err.message : err) + '</div>';
      } finally {
        try { unsub(); } catch {}
        running = false;
        entries.scrollTop = entries.scrollHeight;
      }
    }

    return { 运行测速 };
  };
})();
