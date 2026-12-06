(() => {
  window.__rbInitSpeedUi = function ({ addMessage, entries }) {
    let running = false;
    const esc = (v) => String(v ?? "").replace(/[<>&"]/g, "");
    const TICKS = [0, 5, 10, 25, 50, 100, 250, 500, 1000];
    const ARC_LEN = 398;

    function 速度转比例(mbps) {
      const v = Math.max(0, Number(mbps) || 0);
      for (let i = 1; i < TICKS.length; i++) {
        if (v <= TICKS[i]) {
          const prev = TICKS[i - 1];
          const frac = (v - prev) / (TICKS[i] - prev);
          return ((i - 1) + frac) / (TICKS.length - 1);
        }
      }
      return 1;
    }

    function 评估网速(downMbps, pingMs) {
      if (downMbps >= 100 && pingMs <= 45) return { txt: "Siêu nhanh", ok: true };
      if (downMbps >= 40 && pingMs <= 80) return { txt: "Mượt · Ổn định", ok: true };
      if (downMbps >= 15) return { txt: "Trung bình", ok: false };
      return { txt: "Hơi chậm", ok: false };
    }

    function 构建仪表盘SVG() {
      const cx = 120, cy = 112, r = 86;
      let tickHtml = "";
      TICKS.forEach((val, idx) => {
        const ang = (-220 + (idx / (TICKS.length - 1)) * 260) * Math.PI / 180;
        const tx = cx + Math.cos(ang) * (r + 17);
        const ty = cy + Math.sin(ang) * (r + 17);
        tickHtml += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="rgba(203,213,225,0.72)" font-size="9.5" font-weight="600">${val}</text>`;
      });
      return (
        `<svg viewBox="0 0 240 206">` +
          `<defs>` +
            `<linearGradient id="rbSpdGradD" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="60%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#30d158"/></linearGradient>` +
            `<linearGradient id="rbSpdGradU" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#6366f1"/><stop offset="60%" stop-color="#a78bfa"/><stop offset="100%" stop-color="#e879f9"/></linearGradient>` +
            `<linearGradient id="rbNeedleG" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="rgba(56,189,248,0.0)"/><stop offset="45%" stop-color="rgba(125,211,252,0.55)"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>` +
          `</defs>` +
          `<path d="M 54.1 167.3 A 86 86 0 1 1 185.9 167.3" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="11" stroke-linecap="round"/>` +
          `<path data-arc d="M 54.1 167.3 A 86 86 0 1 1 185.9 167.3" fill="none" stroke="url(#rbSpdGradD)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${ARC_LEN}" stroke-dashoffset="${ARC_LEN}" style="transition:stroke-dashoffset .32s ease;filter:drop-shadow(0 0 8px rgba(56,189,248,0.6))"/>` +
          `<g data-needle transform="rotate(-130 120 112)" style="transition:transform .32s cubic-bezier(.2,.8,.2,1)">` +
            `<polygon points="116.5,112 120,34 123.5,112" fill="url(#rbNeedleG)" style="filter:drop-shadow(0 0 6px rgba(125,211,252,0.75))"/>` +
            `<circle cx="120" cy="112" r="5" fill="#0f172a" stroke="#7dd3fc" stroke-width="2"/>` +
          `</g>` +
          tickHtml +
        `</svg>`
      );
    }

    function 更新指针(card, mbps, mode, phaseText) {
      const ratio = 速度转比例(mbps);
      const arc = card.querySelector("[data-arc]");
      const needle = card.querySelector("[data-needle]");
      const valEl = card.querySelector("[data-gval]");
      const phEl = card.querySelector("[data-gphase]");
      if (arc) {
        arc.style.strokeDashoffset = String(Math.round(ARC_LEN * (1 - ratio)));
        arc.setAttribute("stroke", mode === "up" ? "url(#rbSpdGradU)" : "url(#rbSpdGradD)");
      }
      if (needle) {
        const deg = -130 + ratio * 260;
        needle.setAttribute("transform", `rotate(${deg.toFixed(1)} 120 112)`);
      }
      if (valEl) valEl.textContent = Number(mbps || 0).toFixed(2);
      if (phEl && phaseText) {
        phEl.textContent = phaseText;
        phEl.style.color = mode === "up" ? "#c4b5fd" : "#38bdf8";
      }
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
        card.innerHTML = '<div class="rb-upd-head"><span class="rb-upd-title">Speedtest ruaxbonz</span></div><div class="rb-upd-ask">Không tìm thấy cầu nối đo mạng (rbUpdater). Hãy khởi động lại Zalo.</div>';
        entries.scrollTop = entries.scrollHeight;
        return;
      }
      running = true;
      card.innerHTML =
        '<div class="rb-upd-head"><span class="rb-upd-title">SPEEDTEST · ruaxbonz.com</span><span class="rb-upd-badge" data-sbadge data-new="1"><i></i>Đang đo…</span></div>' +
        '<div class="rb-spd-top">' +
          '<div class="rb-spd-metric"><span>PING</span><strong data-sp style="color:#30d158">-- ms</strong></div>' +
          '<div class="rb-spd-metric"><span>DOWNLOAD</span><strong data-sd style="color:#38bdf8">--</strong></div>' +
          '<div class="rb-spd-metric"><span>UPLOAD</span><strong data-su style="color:#c4b5fd">--</strong></div>' +
        '</div>' +
        '<div class="rb-spd-gauge-wrap">' +
          构建仪表盘SVG() +
          '<div class="rb-spd-center"><div class="rb-spd-val" data-gval>0.00</div><div class="rb-spd-unit">Mbps</div><div class="rb-spd-phase" data-gphase>PING</div></div>' +
        '</div>' +
        '<div class="rb-upd-step" data-sstep style="text-align:center">Đang kết nối máy chủ Cloudflare…</div>' +
        '<div class="rb-sys-item full" data-smeta style="display:none"><span>Nhà mạng · IP Public · Jitter</span><strong data-smetatxt></strong></div>' +
        '<div data-sact style="display:none;text-align:center"><button type="button" class="rb-spd-go" data-retry>GO</button></div>';
      entries.scrollTop = entries.scrollHeight;

      const stepEl = card.querySelector("[data-sstep]");
      const dEl = card.querySelector("[data-sd]");
      const uEl = card.querySelector("[data-su]");
      const pEl = card.querySelector("[data-sp]");
      const badgeEl = card.querySelector("[data-sbadge]");
      let animMode = "ping";
      let animVal = 0;
      const pulse = setInterval(() => {
        if (!running) return;
        if (animMode === "down") {
          animVal = Math.min(85, animVal + 6 + Math.random() * 14);
          更新指针(card, animVal, "down", "DOWNLOAD");
        } else if (animMode === "up") {
          animVal = Math.min(45, animVal + 4 + Math.random() * 9);
          更新指针(card, animVal, "up", "UPLOAD");
        }
      }, 260);

      const unsub = typeof api.onSpeedProgress === "function"
        ? api.onSpeedProgress((info) => {
            if (stepEl && info && info.label) stepEl.textContent = info.label;
            if (pEl && info && info.pingMs != null) pEl.textContent = info.pingMs + " ms";
            if (dEl && info && info.downMbps != null) dEl.textContent = info.downMbps + " Mbps";
            if (uEl && info && info.upMbps != null) uEl.textContent = info.upMbps + " Mbps";
            const pct = Number(info && info.pct) || 0;
            if (pct >= 35 && pct < 70) { animMode = "down"; }
            else if (pct >= 70 && pct < 92) { animMode = "up"; animVal = 0; }
            if (info && info.downMbps != null && pct < 75) 更新指针(card, info.downMbps, "down", "DOWNLOAD");
            if (info && info.upMbps != null) 更新指针(card, info.upMbps, "up", "UPLOAD");
          })
        : () => {};

      try {
        const res = await api.runSpeedtest();
        clearInterval(pulse);
        if (!res || !res.ok) {
          if (stepEl) stepEl.textContent = "Lỗi: " + esc(res && res.error ? res.error : "Không kết nối được máy chủ");
          if (badgeEl) badgeEl.innerHTML = "<i></i>Thất bại";
          return;
        }
        const grade = 评估网速(res.downMbps, res.pingMs);
        if (pEl) pEl.textContent = res.pingMs + " ms";
        if (dEl) dEl.textContent = res.downMbps + " Mbps";
        if (uEl) uEl.textContent = res.upMbps + " Mbps";
        更新指针(card, res.downMbps, "down", "DOWNLOAD");
        if (badgeEl) {
          badgeEl.dataset.new = grade.ok ? "0" : "1";
          badgeEl.innerHTML = "<i></i>" + grade.txt;
        }
        if (stepEl) stepEl.textContent = "Hoàn tất · Jitter " + res.jitterMs + " ms";
        const metaTxt = [res.isp, res.ip, res.loc, "Jitter " + res.jitterMs + " ms"].filter(Boolean).join(" · ");
        const metaBox = card.querySelector("[data-smeta]");
        const metaEl = card.querySelector("[data-smetatxt]");
        if (metaBox && metaEl && metaTxt) {
          metaBox.style.display = "flex";
          metaEl.textContent = metaTxt;
        }
        const act = card.querySelector("[data-sact]");
        if (act) act.style.display = "block";
        const retryBtn = card.querySelector("[data-retry]");
        if (retryBtn) retryBtn.onclick = () => 运行测速(card);
      } catch (err) {
        clearInterval(pulse);
        if (stepEl) stepEl.textContent = "Lỗi: " + esc(err && err.message ? err.message : err);
      } finally {
        clearInterval(pulse);
        try { unsub(); } catch {}
        running = false;
        entries.scrollTop = entries.scrollHeight;
      }
    }

    return { 运行测速 };
  };
})();
