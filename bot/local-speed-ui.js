(() => {
  window.__rbInitSpeedUi = function ({ addMessage, entries }) {
    let running = false;
    const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");
    const TICKS = [0, 5, 10, 25, 50, 100, 250, 500, 1000];
    const ARC_LEN = 424;

    function 速度转比例(mbps) {
      const v = Math.max(0, Number(mbps) || 0);
      for (let i = 1; i < TICKS.length; i++) {
        if (v <= TICKS[i]) {
          const prev = TICKS[i - 1];
          return ((i - 1) + (v - prev) / (TICKS[i] - prev)) / (TICKS.length - 1);
        }
      }
      return 1;
    }

    function 构建仪表盘SVG() {
      const cx = 140, cy = 108, r = 90;
      let ticks = "";
      TICKS.forEach((val, idx) => {
        const ang = (-225 + (idx / (TICKS.length - 1)) * 270) * Math.PI / 180;
        const tx = cx + Math.cos(ang) * (r - 20);
        const ty = cy + Math.sin(ang) * (r - 20);
        ticks += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="rgba(165,177,206,0.88)" font-size="10" font-weight="700">${val}</text>`;
      });
      return (
        `<svg viewBox="0 0 280 222">` +
          `<defs>` +
            `<linearGradient id="rbOoklaD" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#0088ff"/><stop offset="55%" stop-color="#00e5ff"/><stop offset="100%" stop-color="#22ffbb"/></linearGradient>` +
            `<linearGradient id="rbOoklaU" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#7c3aed"/><stop offset="55%" stop-color="#bf71ff"/><stop offset="100%" stop-color="#f472b6"/></linearGradient>` +
            `<linearGradient id="rbOoklaN" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="rgba(255,255,255,0)"/><stop offset="30%" stop-color="rgba(255,255,255,0.45)"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>` +
          `</defs>` +
          `<path d="M 76.4 171.6 A 90 90 0 1 1 203.6 171.6" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="14" stroke-linecap="round"/>` +
          `<path data-arc d="M 76.4 171.6 A 90 90 0 1 1 203.6 171.6" fill="none" stroke="url(#rbOoklaD)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${ARC_LEN}" stroke-dashoffset="${ARC_LEN}" style="transition:stroke-dashoffset .18s linear;filter:drop-shadow(0 0 10px rgba(0,229,255,0.55))"/>` +
          ticks +
          `<g data-needle transform="rotate(-135 140 108)" style="transition:transform .18s linear">` +
            `<polygon points="136,88 140,26 144,88" fill="url(#rbOoklaN)" style="filter:drop-shadow(0 0 6px rgba(255,255,255,0.8))"/>` +
          `</g>` +
        `</svg>`
      );
    }

    function 绘制曲线(svgEl, pts, color) {
      if (!svgEl || pts.length < 2) return;
      const max = Math.max(10, ...pts);
      const step = 120 / Math.max(1, pts.length - 1);
      const d = pts.map((v, i) => `${(i * step).toFixed(1)},${(22 - (v / max) * 19).toFixed(1)}`).join(" ");
      svgEl.innerHTML = `<polyline points="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    function 更新指针(card, mbps, mode) {
      const ratio = 速度转比例(mbps);
      const arc = card.querySelector("[data-arc]");
      const needle = card.querySelector("[data-needle]");
      const valEl = card.querySelector("[data-gval]");
      if (arc) {
        arc.style.strokeDashoffset = String(Math.round(ARC_LEN * (1 - ratio)));
        arc.setAttribute("stroke", mode === "up" ? "url(#rbOoklaU)" : "url(#rbOoklaD)");
      }
      if (needle) needle.setAttribute("transform", `rotate(${(-135 + ratio * 270).toFixed(1)} 140 108)`);
      if (valEl) valEl.textContent = Number(mbps || 0).toFixed(2);
    }

    async function 运行测速(existingCard) {
      if (running) return;
      const api = window.rbUpdater;
      let card = existingCard;
      if (!card) {
        const b = addMessage("");
        card = document.createElement("div");
        card.className = "rb-spd-card";
        b.replaceChildren(card);
      }
      if (!api || typeof api.runSpeedtest !== "function") {
        card.innerHTML = '<div class="rb-upd-ask">Không tìm thấy cầu nối đo mạng (rbUpdater). Hãy khởi động lại Zalo.</div>';
        return;
      }
      running = true;
      card.innerHTML =
        '<div class="rb-spd-top">' +
          '<div class="rb-spd-metric"><span style="color:#00e5ff">↓ DOWNLOAD <small>Mbps</small></span><strong data-sd>—</strong><svg class="rb-spd-spark" viewBox="0 0 120 24" data-spark-d></svg></div>' +
          '<div class="rb-spd-metric"><span style="color:#bf71ff">↑ UPLOAD <small>Mbps</small></span><strong data-su>—</strong><svg class="rb-spd-spark" viewBox="0 0 120 24" data-spark-u></svg></div>' +
          '<div class="rb-spd-metric"><span>PING</span><strong data-sp style="font-size:21px;color:#22ffbb">—</strong><small data-sj>Jitter — ms</small></div>' +
        '</div>' +
        '<div class="rb-spd-gauge-wrap">' +
          构建仪表盘SVG() +
          '<div class="rb-spd-center"><div class="rb-spd-val" data-gval>0.00</div><div class="rb-spd-unit">Mbps</div></div>' +
        '</div>' +
        '<div class="rb-upd-step" data-sstep style="text-align:center">Đang kết nối máy chủ Speedtest…</div>' +
        '<div class="rb-spd-foot">' +
          '<div class="rb-spd-node"><span data-isp-ip>Đang nhận diện…</span><strong data-isp-name>Nhà mạng</strong></div>' +
          '<button type="button" class="rb-spd-go" data-retry disabled>…</button>' +
          '<div class="rb-spd-node right"><span data-srv-loc>Cloudflare Edge</span><strong>Server Speedtest</strong></div>' +
        '</div>';
      entries.scrollTop = entries.scrollHeight;

      const stepEl = card.querySelector("[data-sstep]");
      const dEl = card.querySelector("[data-sd]");
      const uEl = card.querySelector("[data-su]");
      const pEl = card.querySelector("[data-sp]");
      const jEl = card.querySelector("[data-sj]");
      const spD = card.querySelector("[data-spark-d]");
      const spU = card.querySelector("[data-spark-u]");
      const goBtn = card.querySelector("[data-retry]");
      const dPts = [0], uPts = [0];

      const unsub = typeof api.onSpeedProgress === "function"
        ? api.onSpeedProgress((info) => {
            if (!info) return;
            if (stepEl && info.label) stepEl.textContent = info.label;
            if (pEl && info.pingMs != null) pEl.textContent = info.pingMs + " ms";
            if (jEl && info.jitterMs != null) jEl.textContent = "Jitter " + info.jitterMs + " ms";
            if (dEl && info.downMbps != null) dEl.textContent = info.downMbps;
            if (uEl && info.upMbps != null) uEl.textContent = info.upMbps;
            if (info.liveDown != null) {
              if (dEl) dEl.textContent = info.liveDown;
              dPts.push(info.liveDown);
              更新指针(card, info.liveDown, "down");
              绘制曲线(spD, dPts, "#00e5ff");
            }
            if (info.liveUp != null) {
              if (uEl) uEl.textContent = info.liveUp;
              uPts.push(info.liveUp);
              更新指针(card, info.liveUp, "up");
              绘制曲线(spU, uPts, "#bf71ff");
            }
          })
        : () => {};

      try {
        const res = await api.runSpeedtest();
        if (!res || !res.ok) {
          if (stepEl) stepEl.textContent = "Lỗi: " + esc(res && res.error ? res.error : "Không kết nối được máy chủ");
          return;
        }
        if (pEl) pEl.textContent = res.pingMs + " ms";
        if (jEl) jEl.textContent = "Jitter " + res.jitterMs + " ms";
        if (dEl) dEl.textContent = res.downMbps;
        if (uEl) uEl.textContent = res.upMbps;
        dPts.push(res.downMbps);
        uPts.push(res.upMbps);
        绘制曲线(spD, dPts, "#00e5ff");
        绘制曲线(spU, uPts, "#bf71ff");
        更新指针(card, res.downMbps, "down");
        if (stepEl) stepEl.textContent = "Hoàn tất · Speedtest trực tiếp trên Zalo";
        const ipEl = card.querySelector("[data-isp-ip]");
        const ispEl = card.querySelector("[data-isp-name]");
        const locEl = card.querySelector("[data-srv-loc]");
        if (ipEl) ipEl.textContent = res.ip || "IP Public";
        if (ispEl) ispEl.textContent = res.isp || "Nhà mạng";
        if (locEl && res.loc) locEl.textContent = res.loc;
      } catch (err) {
        if (stepEl) stepEl.textContent = "Lỗi: " + esc(err && err.message ? err.message : err);
      } finally {
        try { unsub(); } catch {}
        running = false;
        if (goBtn) {
          goBtn.disabled = false;
          goBtn.textContent = "GO";
          goBtn.onclick = () => 运行测速(card);
        }
        entries.scrollTop = entries.scrollHeight;
      }
    }

    return { 运行测速 };
  };
})();
