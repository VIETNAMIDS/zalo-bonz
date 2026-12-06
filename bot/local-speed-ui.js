(() => {
  window.__rbInitSpeedUi = function ({ addMessage, entries, onBack, getLang }) {
    let running = false;
    const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");
    const addBack = (el) => {
      if (typeof onBack !== "function" || !el) return;
      const w = document.createElement("div");
      w.className = "rb-back-row";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rb-back-btn";
      btn.textContent = getLang && getLang() === "en" ? "← Back to Menu" : "← Quay trở về";
      btn.onclick = () => onBack();
      w.appendChild(btn);
      el.appendChild(w);
    };
    const TICKS = [0, 5, 10, 25, 50, 100, 250, 500, 1000];
    const ARC_LEN = 396;
    const OOKLA_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 193 24"><path d="m35.7 19.3 1.9-2.3c1.7 1.5 3.5 2.4 5.8 2.4 2 0 3.2-.9 3.2-2.3V17c0-1.3-.7-2-4.1-2.8-3.9-.9-6.1-2.1-6.1-5.5 0-3.1 2.6-5.3 6.3-5.3 2.7 0 4.8.8 6.7 2.3l-1.7 2.4c-1.6-1.2-3.3-1.9-5-1.9-1.9 0-3 1-3 2.2v.1c0 1.4.8 2.1 4.4 2.9 3.9.9 5.9 2.3 5.9 5.4v.1c0 3.4-2.7 5.5-6.6 5.5-2.9-.2-5.5-1.1-7.7-3.1m23.9-6.1c2.4 0 3.9-1.4 3.9-3.3 0-2.2-1.5-3.3-3.9-3.3h-3.7v6.6zm-7-9.5h7.2c4.3 0 7 2.4 7 6.1v.1c0 4.1-3.3 6.3-7.3 6.3h-3.6V22h-3.2zm17 0h13.6v2.8H72.8v4.8H82v2.9h-9.2v4.9h10.5V22H69.6zm17 0h13.6v2.8H89.8v4.8H99v2.9h-9.2v4.9h10.5V22H86.6zm20.2 2.9v12.5h3.6c3.8 0 6.4-2.6 6.4-6.2v-.1c0-3.6-2.5-6.2-6.4-6.2zm-3.2-2.9h6.8c5.8 0 9.7 3.9 9.7 9.1v.1c0 5.2-4 9.2-9.7 9.2h-6.8zm24.2 2.9H122V3.7h14.9v2.9h-5.8V22h-3.3zm12.5-2.9h13.6v2.8h-10.4v4.8h9.2v2.9h-9.2v4.9H154V22h-13.7zm16.3 15.6 1.9-2.3c1.7 1.5 3.5 2.4 5.8 2.4 2 0 3.2-.9 3.2-2.3V17c0-1.3-.7-2-4.1-2.8-3.9-.9-6.1-2.1-6.1-5.5 0-3.1 2.6-5.3 6.3-5.3 2.7 0 4.8.8 6.7 2.3l-1.7 2.4c-1.6-1.2-3.3-1.9-5-1.9-1.9 0-3 1-3 2.2v.1c0 1.4.8 2.1 4.4 2.9 3.9.9 5.9 2.3 5.9 5.4v.1c0 3.4-2.7 5.5-6.6 5.5-2.9-.2-5.5-1.1-7.7-3.1m22.1-12.7h-5.8V3.7h14.9v2.9H182V22h-3.3zM23 23c2.3-2.3 3.8-5.5 3.8-9.1C26.8 6.8 21 1 13.9 1S1 6.8 1 13.9c0 3.6 1.4 6.8 3.8 9.1l1.8-1.8c-1.9-1.9-3-4.4-3-7.3 0-5.7 4.6-10.3 10.3-10.3s10.3 4.6 10.3 10.3c0 2.8-1.2 5.4-3 7.3z"></path><path d="m13.5 16.5-2.2-2.3 7.3-6.4 1.3 1.4z"></path></svg>';
    const USER_ICO = '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M22.27 22.385a.73.73 0 0 1-.733-.727v-.483c0-1.337-.83-2.536-2.062-2.976-1.518-.545-4.037-1.194-7.475-1.194s-5.957.65-7.47 1.19c-1.23.44-2.06 1.638-2.06 2.975v.48a.735.735 0 0 1-1.47.004v-.48c0-1.957 1.22-3.706 3.036-4.355 1.622-.584 4.317-1.277 7.964-1.277s6.34.693 7.964 1.276C21.78 17.47 23 19.22 23 21.174v.48c0 .4-.33.73-.73.73zM12 3.085c2.425 0 4.4 1.975 4.4 4.4s-1.974 4.4-4.4 4.4-4.4-1.973-4.4-4.4 1.975-4.4 4.4-4.4m0-1.468a5.87 5.87 0 0 0 0 11.737 5.87 5.87 0 0 0 0-11.74z"></path></svg>';
    const SRV_ICO = '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M5.921 9.858v1.447l-2.605.001a.87.87 0 0 0-.86.751l-.008.118-.001 1.505 3.635.001a2.29 2.29 0 0 0 1.962 1.441l.169.006H2.447v2.373h7.527v-2.373h1.447v5.327a2.316 2.316 0 0 1-2.316 2.316H3.316A2.32 2.32 0 0 1 1 20.453v-8.279a2.316 2.316 0 0 1 2.316-2.316zm14.763 0A2.316 2.316 0 0 1 23 12.174v8.279a2.316 2.316 0 0 1-2.316 2.316h-5.789a2.316 2.316 0 0 1-2.316-2.316v-5.327h1.446v2.373h7.527v-2.373h-5.765c.967 0 1.795-.599 2.131-1.447l3.634-.001v-1.505a.87.87 0 0 0-.751-.86l-.118-.008-2.606-.001V9.858zM14.895 1.232a2.316 2.316 0 0 1 2.316 2.316v8.279a2.316 2.316 0 0 1-2.316 2.316h-5.79a2.316 2.316 0 0 1-2.316-2.316v-8.28a2.316 2.316 0 0 1 2.316-2.316h5.79z"></path></svg>';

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
      const cx = 140, cy = 114, r = 84;
      let ticks = "";
      TICKS.forEach((val, idx) => {
        const ang = (-225 + (idx / (TICKS.length - 1)) * 270) * Math.PI / 180;
        const tx = cx + Math.cos(ang) * (r + 19);
        const ty = cy + Math.sin(ang) * (r + 19);
        ticks += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="rgba(165,177,206,0.9)" font-size="10" font-weight="700">${val}</text>`;
      });
      return (
        `<svg viewBox="0 0 280 220">` +
          `<defs>` +
            `<linearGradient id="rbOoklaD" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#6afff3"/><stop offset="48%" stop-color="#1cbfff"/><stop offset="100%" stop-color="#22ffbb"/></linearGradient>` +
            `<linearGradient id="rbOoklaU" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#7c3aed"/><stop offset="55%" stop-color="#bf71ff"/><stop offset="100%" stop-color="#f472b6"/></linearGradient>` +
            `<linearGradient id="rbOoklaN" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="rgba(255,255,255,0)"/><stop offset="30%" stop-color="rgba(255,255,255,0.45)"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>` +
          `</defs>` +
          `<path d="M 80.6 173.4 A 84 84 0 1 1 199.4 173.4" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="14" stroke-linecap="round"/>` +
          `<path data-arc d="M 80.6 173.4 A 84 84 0 1 1 199.4 173.4" fill="none" stroke="url(#rbOoklaD)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${ARC_LEN}" stroke-dashoffset="${ARC_LEN}" style="transition:stroke-dashoffset .18s ease-out;filter:drop-shadow(0 0 10px rgba(28,191,255,0.58))"/>` +
          ticks +
          `<g data-needle transform="rotate(-135 140 114)" style="transition:transform .18s ease-out">` +
            `<polygon points="136,94 140,36 144,94" fill="url(#rbOoklaN)" style="filter:drop-shadow(0 0 6px rgba(255,255,255,0.8))"/>` +
          `</g>` +
        `</svg>`
      );
    }

    function 绘制曲线(svgEl, pts, color) {
      if (!svgEl || pts.length < 2) return;
      const max = Math.max(10, ...pts);
      const step = 120 / Math.max(1, pts.length - 1);
      const d = pts.map((v, i) => `${(i * step).toFixed(1)},${(20 - (v / max) * 17).toFixed(1)}`).join(" ");
      svgEl.innerHTML = `<polyline points="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    function 更新指针(card, mbps, mode, dur) {
      const ratio = 速度转比例(mbps);
      const arc = card.querySelector("[data-arc]");
      const needle = card.querySelector("[data-needle]");
      const valEl = card.querySelector("[data-gval]");
      const phEl = card.querySelector("[data-gphase]");
      const sec = dur || ".16s";
      if (arc) {
        arc.style.transition = `stroke-dashoffset ${sec} cubic-bezier(0.22,1,0.36,1)`;
        arc.style.strokeDashoffset = String(Math.round(ARC_LEN * (1 - ratio)));
        arc.setAttribute("stroke", mode === "up" ? "url(#rbOoklaU)" : "url(#rbOoklaD)");
        arc.style.filter = mode === "up"
          ? "drop-shadow(0 0 10px rgba(191,113,255,0.62))"
          : "drop-shadow(0 0 10px rgba(28,191,255,0.58))";
      }
      if (needle) {
        needle.style.transition = `transform ${sec} cubic-bezier(0.22,1,0.36,1)`;
        needle.setAttribute("transform", `rotate(${(-135 + ratio * 270).toFixed(1)} 140 114)`);
      }
      if (valEl) valEl.textContent = Number(mbps || 0).toFixed(2);
      if (phEl) {
        phEl.textContent = mode === "up" ? "UPLOAD" : (mode === "down" ? "DOWNLOAD" : "");
        phEl.style.color = mode === "up" ? "#bf71ff" : "#1cbfff";
      }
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
        addBack(card);
        return;
      }
      running = true;
      card.innerHTML =
        '<div class="rb-spd-brand">' + OOKLA_LOGO + '<span class="rb-upd-badge" data-sbadge data-new="1"><i></i>MULTI</span></div>' +
        '<div class="rb-spd-top">' +
          '<div class="rb-spd-metric"><span style="color:#1cbfff">↓ DOWNLOAD <small>Mbps</small></span><strong data-sd>—</strong><svg class="rb-spd-spark" viewBox="0 0 120 22" data-spark-d></svg></div>' +
          '<div class="rb-spd-metric"><span style="color:#bf71ff">↑ UPLOAD <small>Mbps</small></span><strong data-su>—</strong><svg class="rb-spd-spark" viewBox="0 0 120 22" data-spark-u></svg></div>' +
          '<div class="rb-spd-metric"><span>PING</span><strong data-sp style="font-size:22px;color:#51FBF2">—</strong><small data-sj>Jitter — ms</small></div>' +
        '</div>' +
        '<div class="rb-spd-gauge-wrap">' +
          构建仪表盘SVG() +
          '<div class="rb-spd-center"><div class="rb-spd-val" data-gval>0.00</div><div class="rb-spd-unit">Mbps</div><div class="rb-spd-unit" data-gphase style="font-weight:800;letter-spacing:1px;margin-top:2px"></div></div>' +
        '</div>' +
        '<div class="rb-upd-step" data-sstep style="text-align:center">Đang kết nối máy chủ Speedtest…</div>' +
        '<div class="rb-spd-foot">' +
          '<div class="rb-spd-node"><div class="rb-spd-ico">' + USER_ICO + '</div><div class="rb-spd-node-txt"><span data-isp-ip>Finding provider…</span><strong data-isp-name>Nhà mạng</strong></div></div>' +
          '<div class="rb-spd-go-wrap"><div class="rb-spd-go-ring"></div><button type="button" class="rb-spd-go" data-retry disabled><span>…</span></button></div>' +
          '<div class="rb-spd-node right"><div class="rb-spd-node-txt"><span data-srv-loc>Cloudflare Edge</span><strong>Speedtest Server</strong></div><div class="rb-spd-ico">' + SRV_ICO + '</div></div>' +
        '</div>';
      addBack(card);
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
            if (info.phase === "zero") {
              更新指针(card, 0, "down", ".42s");
              return;
            }
            if (info.liveDown != null) {
              if (dEl) dEl.textContent = info.liveDown;
              dPts.push(info.liveDown);
              更新指针(card, info.liveDown, "down");
              绘制曲线(spD, dPts, "#1cbfff");
            }
            if (info.liveUp != null) {
              if (uEl && info.liveUp > 0) uEl.textContent = info.liveUp;
              if (info.liveUp > 0) {
                uPts.push(info.liveUp);
                绘制曲线(spU, uPts, "#bf71ff");
              }
              更新指针(card, info.liveUp, "up");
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
        绘制曲线(spD, dPts, "#1cbfff");
        绘制曲线(spU, uPts, "#bf71ff");
        更新指针(card, res.upMbps, "up");
        if (stepEl) stepEl.textContent = "Hoàn tất · Speedtest by Ookla (Native trong Zalo)";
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
          goBtn.innerHTML = "<span>GO</span>";
          goBtn.onclick = () => 运行测速(card);
        }
        entries.scrollTop = entries.scrollHeight;
      }
    }

    return { 运行测速 };
  };
})();
