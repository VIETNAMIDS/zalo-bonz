(() => {
  if (typeof window === "undefined") return;

  function resizeDataUrl(dataUrl, maxDim = 1360) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  window.__rbReadImageFile = function (file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error("Không có file ảnh"));
      const fr = new FileReader();
      fr.onload = async () => resolve(await resizeDataUrl(String(fr.result || "")));
      fr.onerror = () => reject(new Error("Không đọc được ảnh"));
      fr.readAsDataURL(file);
    });
  };

  window.__rbOpenScreenCrop = function (dataUrl, onPick) {
    const old = document.getElementById("rb-crop-mask");
    if (old) old.remove();

    const mask = document.createElement("div");
    mask.id = "rb-crop-mask";
    mask.innerHTML =
      '<div class="rb-crop-bar">' +
        '<span>Kéo chuột chọn vùng ảnh cần hỏi AI</span>' +
        '<div style="display:flex;gap:7px">' +
          '<button type="button" class="rb-r9-btn is-primary" data-full>Lấy toàn màn hình</button>' +
          '<button type="button" class="rb-r9-btn" data-cancel>Huỷ</button>' +
        '</div>' +
      '</div>' +
      '<div class="rb-crop-stage"><img src="' + dataUrl + '" draggable="false"><div class="rb-crop-rect" hidden></div></div>';
    document.body.appendChild(mask);

    const stage = mask.querySelector(".rb-crop-stage");
    const imgEl = stage.querySelector("img");
    const rectEl = mask.querySelector(".rb-crop-rect");
    let start = null;

    mask.querySelector("[data-cancel]").onclick = () => mask.remove();
    mask.querySelector("[data-full]").onclick = async () => {
      mask.remove();
      if (onPick) onPick(await resizeDataUrl(dataUrl));
    };

    stage.onmousedown = (e) => {
      if (e.button !== 0) return;
      const b = imgEl.getBoundingClientRect();
      start = {
        x: Math.max(b.left, Math.min(b.right, e.clientX)),
        y: Math.max(b.top, Math.min(b.bottom, e.clientY)),
        b
      };
      rectEl.hidden = false;
      rectEl.style.left = start.x + "px";
      rectEl.style.top = start.y + "px";
      rectEl.style.width = "0px";
      rectEl.style.height = "0px";
    };

    stage.onmousemove = (e) => {
      if (!start) return;
      const cx = Math.max(start.b.left, Math.min(start.b.right, e.clientX));
      const cy = Math.max(start.b.top, Math.min(start.b.bottom, e.clientY));
      rectEl.style.left = Math.min(start.x, cx) + "px";
      rectEl.style.top = Math.min(start.y, cy) + "px";
      rectEl.style.width = Math.abs(cx - start.x) + "px";
      rectEl.style.height = Math.abs(cy - start.y) + "px";
    };

    window.addEventListener("mouseup", async function onUp(e) {
      if (!start) return;
      window.removeEventListener("mouseup", onUp);
      const b = start.b;
      const cx = Math.max(b.left, Math.min(b.right, e.clientX));
      const cy = Math.max(b.top, Math.min(b.bottom, e.clientY));
      const rx = Math.min(start.x, cx) - b.left;
      const ry = Math.min(start.y, cy) - b.top;
      const rw = Math.abs(cx - start.x);
      const rh = Math.abs(cy - start.y);
      start = null;
      if (rw < 18 || rh < 18) return;

      const natW = imgEl.naturalWidth || b.width;
      const natH = imgEl.naturalHeight || b.height;
      const sx = (rx / b.width) * natW;
      const sy = (ry / b.height) * natH;
      const sw = (rw / b.width) * natW;
      const sh = (rh / b.height) * natH;

      const cv = document.createElement("canvas");
      const scale = Math.min(1, 1360 / Math.max(sw, sh));
      cv.width = Math.max(1, Math.round(sw * scale));
      cv.height = Math.max(1, Math.round(sh * scale));
      cv.getContext("2d").drawImage(imgEl, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      const out = cv.toDataURL("image/jpeg", 0.92);
      mask.remove();
      if (onPick) onPick(out);
    });
  };
})();
