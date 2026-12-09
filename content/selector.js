// iShot Smart Element Snap, Pixel Loupe & Floating Action Bar
// Author: imonz | https://imonz.ir

(() => {
  if (window.__ishotSelectorActive) return;
  window.__ishotSelectorActive = true;

  const TEXTS = {
    en: {
      dir: "ltr",
      hint: "Click an element to snap, or drag to select area • Enter: Copy • Esc: Cancel",
      copy: "Copy",
      copied: "Copied!",
      frame: "Frame",
      edit: "Edit",
      save: "Save",
      cancel: "Cancel"
    },
    fa: {
      dir: "rtl",
      hint: "روی یک المان کلیک کنید یا با موس کادر بکشید • Enter: کپی • Esc: لغو",
      copy: "کپی",
      copied: "کپی شد!",
      frame: "قاب",
      edit: "ویرایش",
      save: "ذخیره",
      cancel: "لغو"
    }
  };

  let state = {
    screenshotImg: null,
    dpr: window.devicePixelRatio || 1,
    lang: "en",
    pageTitle: document.title || "Web Page",
    pageUrl: location.href,
    mode: "hover", // hover | dragging | locked
    startX: 0,
    startY: 0,
    rect: null, // { x, y, w, h }
    hoveredLabel: "",
    frameEnabled: false
  };

  let root, selBox, dimBadge, loupeCanvas, loupeCtx, floatingBar, frameWrap;

  function cleanup() {
    window.__ishotSelectorActive = false;
    document.removeEventListener("keydown", onKeyDown, true);
    if (root) root.remove();
  }

  function createUI() {
    const t = TEXTS[state.lang] || TEXTS.en;
    root = document.createElement("div");
    root.id = "ishot-overlay-root";
    root.dir = t.dir;

    const hint = document.createElement("div");
    hint.id = "ishot-hint-pill";
    hint.textContent = t.hint;
    root.appendChild(hint);

    frameWrap = document.createElement("div");
    frameWrap.id = "ishot-preview-frame-wrap";
    let displayDomain = state.pageUrl;
    try {
      displayDomain = new URL(state.pageUrl).hostname || state.pageUrl;
    } catch (_) {}
    frameWrap.innerHTML = `
      <div id="ishot-preview-frame-bar">
        <span class="ishot-dot r"></span>
        <span class="ishot-dot y"></span>
        <span class="ishot-dot g"></span>
        <span class="ishot-url-pill">${escapeHtml(displayDomain)}</span>
      </div>
    `;
    root.appendChild(frameWrap);

    selBox = document.createElement("div");
    selBox.id = "ishot-selection-box";
    root.appendChild(selBox);

    dimBadge = document.createElement("div");
    dimBadge.id = "ishot-dim-badge";
    root.appendChild(dimBadge);

    loupeCanvas = document.createElement("canvas");
    loupeCanvas.id = "ishot-loupe";
    loupeCanvas.width = 116;
    loupeCanvas.height = 116;
    loupeCtx = loupeCanvas.getContext("2d");
    root.appendChild(loupeCanvas);

    floatingBar = document.createElement("div");
    floatingBar.id = "ishot-floating-bar";
    floatingBar.innerHTML = `
      <button type="button" class="ishot-fb-btn primary" id="ishot-act-copy">📋 <span>${t.copy}</span></button>
      <button type="button" class="ishot-fb-btn" id="ishot-act-frame">🖼️ <span>${t.frame}</span></button>
      <button type="button" class="ishot-fb-btn" id="ishot-act-edit">✏️ <span>${t.edit}</span></button>
      <button type="button" class="ishot-fb-btn" id="ishot-act-save">💾 <span>${t.save}</span></button>
      <button type="button" class="ishot-fb-btn danger" id="ishot-act-cancel">✕</button>
    `;
    root.appendChild(floatingBar);

    document.documentElement.appendChild(root);

    // Events
    root.addEventListener("mousedown", onMouseDown);
    root.addEventListener("mousemove", onMouseMove);
    root.addEventListener("mouseup", onMouseUp);
    document.addEventListener("keydown", onKeyDown, true);

    floatingBar.addEventListener("mousedown", (e) => e.stopPropagation());
    document.getElementById("ishot-act-copy").addEventListener("click", handleCopy);
    document.getElementById("ishot-act-frame").addEventListener("click", handleToggleFrame);
    document.getElementById("ishot-act-edit").addEventListener("click", handleEdit);
    document.getElementById("ishot-act-save").addEventListener("click", handleSave);
    document.getElementById("ishot-act-cancel").addEventListener("click", cleanup);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[m]));
  }

  function detectElementAt(x, y) {
    // Temporarily allow elementsFromPoint through overlay
    root.style.pointerEvents = "none";
    const els = document.elementsFromPoint(x, y);
    root.style.pointerEvents = "auto";

    for (const el of els) {
      if (!el || el === document.documentElement || el === document.body) continue;
      if (el.id && el.id.startsWith("ishot-")) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 16 && r.height >= 16 && r.width <= window.innerWidth && r.height <= window.innerHeight) {
        const tag = el.tagName.toLowerCase();
        const cls = typeof el.className === "string" && el.className.trim()
          ? "." + el.className.trim().split(/\s+/)[0]
          : "";
        return {
          rect: {
            x: Math.max(0, Math.round(r.left)),
            y: Math.max(0, Math.round(r.top)),
            w: Math.min(window.innerWidth - Math.max(0, Math.round(r.left)), Math.round(r.width)),
            h: Math.min(window.innerHeight - Math.max(0, Math.round(r.top)), Math.round(r.height))
          },
          label: `${tag}${cls}`
        };
      }
    }
    return null;
  }

  function renderSelectionBox() {
    if (!state.rect || state.rect.w < 4 || state.rect.h < 4) {
      selBox.style.display = "none";
      dimBadge.style.display = "none";
      frameWrap.style.display = "none";
      return;
    }

    const { x, y, w, h } = state.rect;
    selBox.style.display = "block";
    selBox.style.left = `${x}px`;
    selBox.style.top = `${y}px`;
    selBox.style.width = `${w}px`;
    selBox.style.height = `${h}px`;
    selBox.classList.toggle("locked", state.mode === "locked");

    // Live Browser Frame Preview toggle
    if (state.mode === "locked" && state.frameEnabled) {
      const headerH = 32;
      const topPos = Math.max(4, y - headerH);
      frameWrap.style.display = "block";
      frameWrap.style.left = `${x}px`;
      frameWrap.style.top = `${topPos}px`;
      frameWrap.style.width = `${w}px`;
      frameWrap.style.height = `${h + (y - topPos)}px`;
    } else {
      frameWrap.style.display = "none";
    }

    dimBadge.style.display = "block";
    const prefix = state.mode === "hover" && state.hoveredLabel ? `${state.hoveredLabel} • ` : "";
    dimBadge.textContent = `${prefix}${Math.round(w)} × ${Math.round(h)}`;
    const badgeTop = y > 30 ? y - 26 : y + 6;
    dimBadge.style.left = `${Math.min(window.innerWidth - 150, Math.max(6, x))}px`;
    dimBadge.style.top = `${badgeTop}px`;
  }

  function updateLoupe(clientX, clientY) {
    if (!state.screenshotImg || state.mode === "locked") {
      loupeCanvas.style.display = "none";
      return;
    }
    loupeCanvas.style.display = "block";
    const offset = 22;
    let lx = clientX + offset;
    let ly = clientY + offset;
    if (lx + 120 > window.innerWidth) lx = clientX - 134;
    if (ly + 120 > window.innerHeight) ly = clientY - 134;
    loupeCanvas.style.left = `${lx}px`;
    loupeCanvas.style.top = `${ly}px`;

    const zoom = 4;
    const sampleSize = 116 / zoom; // 29px
    const sx = (clientX - sampleSize / 2) * state.dpr;
    const sy = (clientY - sampleSize / 2) * state.dpr;
    const sw = sampleSize * state.dpr;
    const sh = sampleSize * state.dpr;

    loupeCtx.clearRect(0, 0, 116, 116);
    loupeCtx.imageSmoothingEnabled = false;
    loupeCtx.drawImage(state.screenshotImg, sx, sy, sw, sh, 0, 0, 116, 116);

    // Crosshair
    loupeCtx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    loupeCtx.lineWidth = 1;
    loupeCtx.beginPath();
    loupeCtx.moveTo(58, 0);
    loupeCtx.lineTo(58, 116);
    loupeCtx.moveTo(0, 58);
    loupeCtx.lineTo(116, 58);
    loupeCtx.stroke();
  }

  function positionFloatingBar() {
    if (!state.rect) return;
    const { x, y, w, h } = state.rect;
    floatingBar.style.display = "flex";
    const barRect = floatingBar.getBoundingClientRect();
    let left = x + w - barRect.width;
    if (left < 10) left = x;
    if (left + barRect.width > window.innerWidth - 10) {
      left = window.innerWidth - barRect.width - 10;
    }
    let top = y + h + 10;
    if (top + barRect.height > window.innerHeight - 10) {
      top = Math.max(10, y - barRect.height - 10);
    }
    floatingBar.style.left = `${Math.max(10, left)}px`;
    floatingBar.style.top = `${top}px`;
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    if (floatingBar.contains(e.target)) return;

    floatingBar.style.display = "none";
    frameWrap.style.display = "none";
    state.mode = "dragging";
    state.startX = e.clientX;
    state.startY = e.clientY;
    state.dragMoved = false;
  }

  function onMouseMove(e) {
    if (state.mode === "locked") return;

    if (state.mode === "dragging") {
      const dx = Math.abs(e.clientX - state.startX);
      const dy = Math.abs(e.clientY - state.startY);
      if (dx > 5 || dy > 5) state.dragMoved = true;

      if (state.dragMoved) {
        const x = Math.min(state.startX, e.clientX);
        const y = Math.min(state.startY, e.clientY);
        const w = Math.abs(e.clientX - state.startX);
        const h = Math.abs(e.clientY - state.startY);
        state.rect = { x, y, w, h };
        renderSelectionBox();
      }
      updateLoupe(e.clientX, e.clientY);
      return;
    }

    // Hover mode: smart element snap
    const hit = detectElementAt(e.clientX, e.clientY);
    if (hit) {
      state.rect = hit.rect;
      state.hoveredLabel = hit.label;
    } else {
      state.rect = null;
      state.hoveredLabel = "";
    }
    renderSelectionBox();
    updateLoupe(e.clientX, e.clientY);
  }

  function onMouseUp(e) {
    if (state.mode !== "dragging") return;

    if (!state.dragMoved) {
      // Single click: lock onto hovered smart element!
      const hit = detectElementAt(e.clientX, e.clientY);
      if (hit && hit.rect.w >= 10 && hit.rect.h >= 10) {
        state.rect = hit.rect;
      } else {
        state.mode = "hover";
        return;
      }
    }

    if (!state.rect || state.rect.w < 8 || state.rect.h < 8) {
      state.mode = "hover";
      return;
    }

    state.mode = "locked";
    loupeCanvas.style.display = "none";
    renderSelectionBox();
    positionFloatingBar();
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      cleanup();
    } else if (e.key === "Enter" && state.mode === "locked") {
      e.preventDefault();
      handleCopy();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && state.mode === "locked") {
      e.preventDefault();
      handleSave();
    }
  }

  function renderCroppedCanvas() {
    const { x, y, w, h } = state.rect;
    const dpr = state.dpr;
    const cropW = Math.round(w * dpr);
    const cropH = Math.round(h * dpr);

    if (!state.frameEnabled) {
      const c = document.createElement("canvas");
      c.width = cropW;
      c.height = cropH;
      const ctx = c.getContext("2d");
      ctx.drawImage(
        state.screenshotImg,
        Math.round(x * dpr),
        Math.round(y * dpr),
        cropW,
        cropH,
        0,
        0,
        cropW,
        cropH
      );
      return c;
    }

    // Render with sleek Browser Window Frame + Soft Drop Shadow
    const pad = Math.round(28 * dpr);
    const barH = Math.round(36 * dpr);
    const radius = Math.round(12 * dpr);
    const winW = cropW;
    const winH = cropH + barH;

    const c = document.createElement("canvas");
    c.width = winW + pad * 2;
    c.height = winH + pad * 2;
    const ctx = c.getContext("2d");

    // Subtle dark gradient backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, c.width, c.height);
    bgGrad.addColorStop(0, "#0f172a");
    bgGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Shadow
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = Math.round(26 * dpr);
    ctx.shadowOffsetY = Math.round(10 * dpr);
    roundRectPath(ctx, pad, pad, winW, winH, radius);
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.restore();

    // Clip rounded window
    ctx.save();
    roundRectPath(ctx, pad, pad, winW, winH, radius);
    ctx.clip();

    // Top bar
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(pad, pad, winW, barH);

    // Traffic dots
    const dotY = pad + barH / 2;
    const dotR = Math.round(5 * dpr);
    const dotGap = Math.round(16 * dpr);
    const dotStart = pad + Math.round(16 * dpr);
    const colors = ["#ef4444", "#f59e0b", "#10b981"];
    colors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(dotStart + i * dotGap, dotY, dotR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    // Domain pill
    let host = state.pageUrl;
    try { host = new URL(state.pageUrl).hostname || state.pageUrl; } catch (_) {}
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${Math.round(12 * dpr)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(host, dotStart + dotGap * 3 + Math.round(8 * dpr), dotY);

    // Screenshot content
    ctx.drawImage(
      state.screenshotImg,
      Math.round(x * dpr),
      Math.round(y * dpr),
      cropW,
      cropH,
      pad,
      pad + barH,
      cropW,
      cropH
    );
    ctx.restore();

    // Outer border
    ctx.save();
    roundRectPath(ctx, pad, pad, winW, winH, radius);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
    ctx.lineWidth = Math.max(1, Math.round(1 * dpr));
    ctx.stroke();
    ctx.restore();

    return c;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function handleToggleFrame() {
    state.frameEnabled = !state.frameEnabled;
    const btn = document.getElementById("ishot-act-frame");
    btn.classList.toggle("active", state.frameEnabled);
    renderSelectionBox();
  }

  async function handleCopy() {
    const t = TEXTS[state.lang] || TEXTS.en;
    const copyBtn = document.getElementById("ishot-act-copy");
    try {
      const canvas = renderCroppedCanvas();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      copyBtn.classList.remove("primary");
      copyBtn.classList.add("success");
      copyBtn.innerHTML = `✓ <span>${t.copied}</span>`;
      setTimeout(cleanup, 650);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      // Fallback: open editor if page blocks clipboard
      handleEdit();
    }
  }

  function handleEdit() {
    const canvas = renderCroppedCanvas();
    const dataUrl = canvas.toDataURL("image/png");
    chrome.runtime.sendMessage({
      action: "open-editor-with-data",
      dataUrl,
      title: state.pageTitle,
      url: state.pageUrl
    });
    cleanup();
  }

  function handleSave() {
    const canvas = renderCroppedCanvas();
    const dataUrl = canvas.toDataURL("image/png");
    chrome.runtime.sendMessage({
      action: "download-data-url",
      dataUrl,
      filename: `iShot_${Date.now()}.png`
    });
    cleanup();
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "init-selector") {
      state.lang = msg.lang === "fa" ? "fa" : "en";
      state.pageTitle = msg.pageTitle || document.title;
      state.pageUrl = msg.pageUrl || location.href;

      const img = new Image();
      img.onload = () => {
        state.screenshotImg = img;
        createUI();
      };
      img.src = msg.screenshotUrl;
    }
  });
})();
