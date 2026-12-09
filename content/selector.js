// iShot Interactive Area & Smart DOM Element Selector — by iMonZ
(() => {
  if (window.__ishotSelectorActive) return;
  window.__ishotSelectorActive = true;

  let lang = "en";
  let t = ISHOT_I18N.en;
  let state = "hover";
  let startX = 0, startY = 0;
  let rect = null;
  let frameEnabled = false;
  let viewportImg = null;
  let dpr = window.devicePixelRatio || 1;

  const root = document.createElement("div");
  root.id = "ishot-overlay-root";

  const canvas = document.createElement("canvas");
  canvas.id = "ishot-backdrop-canvas";
  const ctx = canvas.getContext("2d");

  const hintPill = document.createElement("div");
  hintPill.id = "ishot-hint-pill";

  const dimBadge = document.createElement("div");
  dimBadge.id = "ishot-dim-badge";

  const loupe = document.createElement("div");
  loupe.id = "ishot-loupe";
  const loupeCanvas = document.createElement("canvas");
  loupeCanvas.id = "ishot-loupe-canvas";
  loupeCanvas.width = 124;
  loupeCanvas.height = 112;
  const loupeCtx = loupeCanvas.getContext("2d");
  const loupeMeta = document.createElement("div");
  loupeMeta.id = "ishot-loupe-meta";
  loupe.appendChild(loupeCanvas);
  loupe.appendChild(loupeMeta);

  const actionBar = document.createElement("div");
  actionBar.id = "ishot-action-bar";

  root.appendChild(canvas);
  root.appendChild(hintPill);
  root.appendChild(dimBadge);
  root.appendChild(loupe);
  root.appendChild(actionBar);

  function resizeCanvas() {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawOverlay();
  }

  function drawOverlay() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);

    ctx.fillStyle = "rgba(15, 23, 42, 0.38)";
    ctx.fillRect(0, 0, vw, vh);

    if (rect && rect.w > 2 && rect.h > 2) {
      ctx.clearRect(rect.x, rect.y, rect.w, rect.h);

      ctx.save();
      ctx.strokeStyle = "#007AFF";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

      const hs = 8;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#007AFF";
      ctx.lineWidth = 2;
      const corners = [
        [rect.x, rect.y],
        [rect.x + rect.w, rect.y],
        [rect.x, rect.y + rect.h],
        [rect.x + rect.w, rect.y + rect.h]
      ];
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, hs / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      dimBadge.style.display = "block";
      dimBadge.textContent = `${Math.round(rect.w)} × ${Math.round(rect.h)} px`;
      const badgeTop = rect.y > 36 ? rect.y - 30 : rect.y + 8;
      dimBadge.style.left = `${Math.max(8, Math.min(vw - 135, rect.x))}px`;
      dimBadge.style.top = `${badgeTop}px`;
    } else {
      dimBadge.style.display = "none";
    }
  }

  function detectSmartElement(clientX, clientY) {
    root.style.pointerEvents = "none";
    const el = document.elementFromPoint(clientX, clientY);
    root.style.pointerEvents = "auto";

    if (!el || el === document.body || el === document.documentElement) {
      return null;
    }

    let candidate = el;
    for (let i = 0; i < 4 && candidate && candidate !== document.body; i++) {
      const r = candidate.getBoundingClientRect();
      if (r.width >= 36 && r.height >= 28 && r.width < window.innerWidth * 0.96 && r.height < window.innerHeight * 0.94) {
        return {
          x: Math.max(0, r.left),
          y: Math.max(0, r.top),
          w: Math.min(window.innerWidth - Math.max(0, r.left), r.width),
          h: Math.min(window.innerHeight - Math.max(0, r.top), r.height)
        };
      }
      candidate = candidate.parentElement;
    }
    return null;
  }

  function updateLoupe(clientX, clientY) {
    if (!viewportImg) {
      loupe.style.display = "none";
      return;
    }
    loupe.style.display = "block";
    const offsetX = clientX + 150 > window.innerWidth ? -142 : 20;
    const offsetY = clientY + 170 > window.innerHeight ? -160 : 20;
    loupe.style.left = `${clientX + offsetX}px`;
    loupe.style.top = `${clientY + offsetY}px`;

    const zoom = 4;
    const sampleW = Math.floor(124 / zoom);
    const sampleH = Math.floor(112 / zoom);
    const sx = Math.max(0, Math.round(clientX * dpr - sampleW / 2));
    const sy = Math.max(0, Math.round(clientY * dpr - sampleH / 2));

    loupeCtx.imageSmoothingEnabled = false;
    loupeCtx.clearRect(0, 0, 124, 112);
    loupeCtx.drawImage(viewportImg, sx, sy, sampleW, sampleH, 0, 0, 124, 112);

    loupeCtx.strokeStyle = "rgba(0, 122, 255, 0.85)";
    loupeCtx.lineWidth = 1;
    loupeCtx.beginPath();
    loupeCtx.moveTo(62, 0);
    loupeCtx.lineTo(62, 112);
    loupeCtx.moveTo(0, 56);
    loupeCtx.lineTo(124, 56);
    loupeCtx.stroke();

    let hex = "#007AFF";
    try {
      const px = loupeCtx.getImageData(62, 56, 1, 1).data;
      hex = "#" + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    } catch (e) {}
    loupeMeta.innerHTML = `<span>${Math.round(clientX)},${Math.round(clientY)}</span><span>${hex}</span>`;
  }

  function buildActionBar() {
    actionBar.dir = t.dir;
    actionBar.innerHTML = `
      <button class="ishot-bar-btn primary" id="ishot-btn-copy">${t.selCopy}</button>
      <button class="ishot-bar-btn ${frameEnabled ? "active" : ""}" id="ishot-btn-frame">${t.selFrame}</button>
      <button class="ishot-bar-btn" id="ishot-btn-edit">${t.selEdit}</button>
      <button class="ishot-bar-btn" id="ishot-btn-save">${t.selSave}</button>
      <button class="ishot-bar-btn danger" id="ishot-btn-cancel">${t.selCancel}</button>
    `;

    actionBar.querySelector("#ishot-btn-copy").onclick = async () => {
      const cropped = await produceCroppedCanvas();
      if (!cropped) return;
      cropped.toBlob(async (blob) => {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          const btn = actionBar.querySelector("#ishot-btn-copy");
          btn.textContent = t.selCopied;
          setTimeout(() => cleanup(), 450);
        } catch (err) {
          const dataUrl = cropped.toDataURL("image/png");
          chrome.runtime.sendMessage({
            action: "finalize-capture",
            dataUrl,
            width: cropped.width,
            height: cropped.height,
            mode: "area"
          });
          cleanup();
        }
      }, "image/png");
    };

    actionBar.querySelector("#ishot-btn-frame").onclick = () => {
      frameEnabled = !frameEnabled;
      actionBar.querySelector("#ishot-btn-frame").classList.toggle("active", frameEnabled);
    };

    actionBar.querySelector("#ishot-btn-edit").onclick = async () => {
      const cropped = await produceCroppedCanvas();
      if (!cropped) return;
      const dataUrl = cropped.toDataURL("image/png");
      chrome.runtime.sendMessage({
        action: "finalize-capture",
        dataUrl,
        width: cropped.width,
        height: cropped.height,
        mode: "area"
      });
      cleanup();
    };

    actionBar.querySelector("#ishot-btn-save").onclick = async () => {
      const cropped = await produceCroppedCanvas();
      if (!cropped) return;
      const dataUrl = cropped.toDataURL("image/png");
      chrome.runtime.sendMessage({
        action: "download-direct",
        dataUrl,
        filename: `iShot_${Date.now()}.png`
      });
      cleanup();
    };

    actionBar.querySelector("#ishot-btn-cancel").onclick = () => cleanup();
  }

  function showActionBar() {
    if (!rect) return;
    buildActionBar();
    actionBar.style.display = "flex";
    const barW = actionBar.offsetWidth || 380;
    const barH = actionBar.offsetHeight || 46;
    const left = Math.max(10, Math.min(window.innerWidth - barW - 10, rect.x + rect.w - barW));
    const top =
      rect.y + rect.h + barH + 14 < window.innerHeight
        ? rect.y + rect.h + 10
        : Math.max(10, rect.y - barH - 10);
    actionBar.style.left = `${left}px`;
    actionBar.style.top = `${top}px`;
  }

  async function produceCroppedCanvas() {
    if (!rect || rect.w < 2 || rect.h < 2) return null;
    root.style.visibility = "hidden";
    await new Promise((r) => setTimeout(r, 85));

    const resp = await chrome.runtime.sendMessage({ action: "grab-viewport-for-crop" });
    root.style.visibility = "visible";

    if (!resp || !resp.ok || !resp.dataUrl) return null;
    const img = await loadImg(resp.dataUrl);
    const scaleX = img.naturalWidth / window.innerWidth;
    const scaleY = img.naturalHeight / window.innerHeight;

    const sx = Math.round(rect.x * scaleX);
    const sy = Math.round(rect.y * scaleY);
    const sw = Math.max(1, Math.round(rect.w * scaleX));
    const sh = Math.max(1, Math.round(rect.h * scaleY));

    const out = document.createElement("canvas");
    out.width = sw;
    out.height = sh;
    const octx = out.getContext("2d");
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    if (frameEnabled && typeof wrapWithBrowserFrame === "function") {
      return wrapWithBrowserFrame(out, window.location.href);
    }
    return out;
  }

  function loadImg(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function onMouseDown(e) {
    if (e.target.closest("#ishot-action-bar")) return;
    state = "dragging";
    actionBar.style.display = "none";
    startX = e.clientX;
    startY = e.clientY;
    rect = { x: startX, y: startY, w: 0, h: 0 };
    drawOverlay();
  }

  function onMouseMove(e) {
    if (state === "dragging") {
      const x = Math.min(startX, e.clientX);
      const y = Math.min(startY, e.clientY);
      const w = Math.abs(e.clientX - startX);
      const h = Math.abs(e.clientY - startY);
      rect = { x, y, w, h };
      drawOverlay();
      updateLoupe(e.clientX, e.clientY);
    } else if (state === "hover") {
      const smart = detectSmartElement(e.clientX, e.clientY);
      rect = smart;
      drawOverlay();
      updateLoupe(e.clientX, e.clientY);
    }
  }

  function onMouseUp(e) {
    if (state !== "dragging") return;
    loupe.style.display = "none";
    if (!rect || (rect.w < 6 && rect.h < 6)) {
      const smart = detectSmartElement(e.clientX, e.clientY);
      if (smart) {
        rect = smart;
        state = "selected";
        drawOverlay();
        showActionBar();
        return;
      }
      state = "hover";
      rect = null;
      drawOverlay();
      return;
    }
    state = "selected";
    drawOverlay();
    showActionBar();
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      cleanup();
    } else if (e.key === "Enter" && state === "selected") {
      const copyBtn = actionBar.querySelector("#ishot-btn-copy");
      if (copyBtn) copyBtn.click();
    }
  }

  function cleanup() {
    window.removeEventListener("resize", resizeCanvas);
    window.removeEventListener("keydown", onKeyDown, true);
    root.remove();
    window.__ishotSelectorActive = false;
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "init-selector") {
      lang = msg.lang || "en";
      t = ISHOT_I18N[lang] || ISHOT_I18N.en;
      hintPill.dir = t.dir;
      hintPill.textContent = t.selHint;
      document.documentElement.appendChild(root);
      resizeCanvas();

      chrome.runtime.sendMessage({ action: "grab-viewport-for-crop" }, async (resp) => {
        if (resp && resp.ok && resp.dataUrl) {
          viewportImg = await loadImg(resp.dataUrl);
        }
      });

      root.addEventListener("mousedown", onMouseDown);
      root.addEventListener("mousemove", onMouseMove);
      root.addEventListener("mouseup", onMouseUp);
      window.addEventListener("resize", resizeCanvas);
      window.addEventListener("keydown", onKeyDown, true);
    }
  });
})();
