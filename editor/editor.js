// iShot Studio Editor, Full-Page Stitcher, Batch Tabs & Offline History
// Author: imonz | https://imonz.ir

let currentLang = "en";
let baseImage = null;
let currentTitle = "iShot Capture";
let currentUrl = "";
let frameEnabled = false;

let activeTool = "rect";
let strokeColor = "#ef4444";
let strokeSize = 4;
let stepCounter = 1;

let annotations = []; // Array of drawable objects
let redoStack = [];
let isDrawing = false;
let currentDraft = null;

// Batch tabs support
let batchItems = [];
let activeBatchIndex = 0;

const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");

function applyLanguage(lang) {
  currentLang = lang;
  const dict = ISHOT_I18N[lang] || ISHOT_I18N.en;
  document.documentElement.lang = lang;
  document.documentElement.dir = dict.dir;

  const langBtn = document.getElementById("langToggle");
  langBtn.textContent = dict.langLabel;
  langBtn.title = dict.langTooltip;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (dict[key]) el.title = dict[key];
  });
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 1800);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function stitchSlicesToDataUrl(meta, slices) {
  const dpr = meta.dpr || 1;
  const firstImg = await loadImage(slices[0].dataUrl);
  const fullW = firstImg.width;
  const fullH = Math.round(meta.totalHeight * dpr);

  const stitchCanvas = document.createElement("canvas");
  stitchCanvas.width = fullW;
  stitchCanvas.height = fullH;
  const sctx = stitchCanvas.getContext("2d");
  sctx.fillStyle = "#ffffff";
  sctx.fillRect(0, 0, fullW, fullH);

  for (const sl of slices) {
    const img = await loadImage(sl.dataUrl);
    const destY = Math.round(sl.y * dpr);
    sctx.drawImage(img, 0, destY);
  }

  return stitchCanvas.toDataURL("image/png");
}

function drawAnnotation(targetCtx, item, sourceImg) {
  targetCtx.save();
  targetCtx.strokeStyle = item.color;
  targetCtx.fillStyle = item.color;
  targetCtx.lineWidth = item.size;
  targetCtx.lineCap = "round";
  targetCtx.lineJoin = "round";

  if (item.type === "rect") {
    targetCtx.strokeRect(item.x, item.y, item.w, item.h);
  } else if (item.type === "arrow") {
    const { x1, y1, x2, y2 } = item;
    targetCtx.beginPath();
    targetCtx.moveTo(x1, y1);
    targetCtx.lineTo(x2, y2);
    targetCtx.stroke();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = Math.max(14, item.size * 4);
    targetCtx.beginPath();
    targetCtx.moveTo(x2, y2);
    targetCtx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    targetCtx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    targetCtx.closePath();
    targetCtx.fill();
  } else if (item.type === "pen") {
    if (item.points.length > 1) {
      targetCtx.beginPath();
      targetCtx.moveTo(item.points[0].x, item.points[0].y);
      for (let i = 1; i < item.points.length; i++) {
        targetCtx.lineTo(item.points[i].x, item.points[i].y);
      }
      targetCtx.stroke();
    }
  } else if (item.type === "blur" && sourceImg) {
    const bx = Math.min(item.x, item.x + item.w);
    const by = Math.min(item.y, item.y + item.h);
    const bw = Math.abs(item.w);
    const bh = Math.abs(item.h);
    if (bw > 4 && bh > 4) {
      // Pixelated redact effect
      const blockSize = 12;
      const tempC = document.createElement("canvas");
      const sw = Math.max(1, Math.floor(bw / blockSize));
      const sh = Math.max(1, Math.floor(bh / blockSize));
      tempC.width = sw;
      tempC.height = sh;
      const tctx = tempC.getContext("2d");
      tctx.drawImage(sourceImg, bx, by, bw, bh, 0, 0, sw, sh);

      targetCtx.imageSmoothingEnabled = false;
      targetCtx.drawImage(tempC, 0, 0, sw, sh, bx, by, bw, bh);
      targetCtx.imageSmoothingEnabled = true;
    }
  } else if (item.type === "step") {
    const r = Math.max(16, item.size * 4.5);
    targetCtx.beginPath();
    targetCtx.arc(item.x, item.y, r, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.lineWidth = 2;
    targetCtx.strokeStyle = "#ffffff";
    targetCtx.stroke();

    targetCtx.fillStyle = "#ffffff";
    targetCtx.font = `bold ${Math.round(r * 1.15)}px -apple-system, sans-serif`;
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText(String(item.num), item.x, item.y + 1);
  } else if (item.type === "text") {
    const fontSize = Math.max(18, item.size * 5);
    targetCtx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    targetCtx.textBaseline = "top";
    targetCtx.fillText(item.text, item.x, item.y);
  }

  targetCtx.restore();
}

function buildAnnotatedBaseCanvas() {
  if (!baseImage) return null;
  const c = document.createElement("canvas");
  c.width = baseImage.width;
  c.height = baseImage.height;
  const cctx = c.getContext("2d");
  cctx.drawImage(baseImage, 0, 0);

  for (const item of annotations) {
    drawAnnotation(cctx, item, baseImage);
  }
  if (currentDraft) {
    drawAnnotation(cctx, currentDraft, baseImage);
  }
  return c;
}

function buildFinalOutputCanvas() {
  const annotated = buildAnnotatedBaseCanvas();
  if (!annotated) return null;
  if (!frameEnabled) return annotated;

  // Wrap inside sleek browser frame
  const pad = 32;
  const barH = 40;
  const radius = 12;
  const winW = annotated.width;
  const winH = annotated.height + barH;

  const out = document.createElement("canvas");
  out.width = winW + pad * 2;
  out.height = winH + pad * 2;
  const octx = out.getContext("2d");

  const grad = octx.createLinearGradient(0, 0, out.width, out.height);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#1e293b");
  octx.fillStyle = grad;
  octx.fillRect(0, 0, out.width, out.height);

  octx.save();
  octx.shadowColor = "rgba(0,0,0,0.55)";
  octx.shadowBlur = 28;
  octx.shadowOffsetY = 12;
  roundRect(octx, pad, pad, winW, winH, radius);
  octx.fillStyle = "#1e293b";
  octx.fill();
  octx.restore();

  octx.save();
  roundRect(octx, pad, pad, winW, winH, radius);
  octx.clip();

  octx.fillStyle = "#0f172a";
  octx.fillRect(pad, pad, winW, barH);

  const dots = ["#ef4444", "#f59e0b", "#10b981"];
  dots.forEach((col, i) => {
    octx.beginPath();
    octx.arc(pad + 18 + i * 18, pad + barH / 2, 5.5, 0, Math.PI * 2);
    octx.fillStyle = col;
    octx.fill();
  });

  let host = currentUrl || currentTitle;
  try {
    if (currentUrl) host = new URL(currentUrl).hostname || currentUrl;
  } catch (_) {}
  octx.fillStyle = "#94a3b8";
  octx.font = "13px -apple-system, BlinkMacSystemFont, sans-serif";
  octx.textBaseline = "middle";
  octx.fillText(host, pad + 82, pad + barH / 2);

  octx.drawImage(annotated, pad, pad + barH);
  octx.restore();

  octx.save();
  roundRect(octx, pad, pad, winW, winH, radius);
  octx.strokeStyle = "rgba(148, 163, 184, 0.3)";
  octx.lineWidth = 1.5;
  octx.stroke();
  octx.restore();

  return out;
}

function roundRect(ctx2, x, y, w, h, r) {
  ctx2.beginPath();
  ctx2.moveTo(x + r, y);
  ctx2.arcTo(x + w, y, x + w, y + h, r);
  ctx2.arcTo(x + w, y + h, x, y + h, r);
  ctx2.arcTo(x, y + h, x, y, r);
  ctx2.arcTo(x, y, x + w, y, r);
  ctx2.closePath();
}

function redraw() {
  const finalC = buildFinalOutputCanvas();
  if (!finalC) return;
  canvas.width = finalC.width;
  canvas.height = finalC.height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(finalC, 0, 0);
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  let x = (e.clientX - rect.left) * scaleX;
  let y = (e.clientY - rect.top) * scaleY;
  if (frameEnabled) {
    x -= 32;
    y -= 72; // 32 pad + 40 barH
  }
  return { x, y };
}

async function setActiveImage(dataUrl, title, url, saveToDb = true) {
  currentTitle = title || "iShot Capture";
  currentUrl = url || "";
  document.getElementById("docTitle").textContent = currentTitle;
  annotations = [];
  redoStack = [];
  stepCounter = 1;

  baseImage = await loadImage(dataUrl);
  redraw();

  if (saveToDb) {
    await saveCaptureToHistory({
      dataUrl,
      title: currentTitle,
      url: currentUrl,
      width: baseImage.width,
      height: baseImage.height
    });
    await renderHistoryList();
  }
}

async function renderHistoryList() {
  const listEl = document.getElementById("historyList");
  const items = await getAllHistoryCaptures();
  listEl.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("div");
    empty.style.color = "#64748b";
    empty.style.fontSize = "12px";
    empty.style.textAlign = "center";
    empty.style.marginTop = "24px";
    empty.textContent = ISHOT_I18N[currentLang].historyEmpty;
    listEl.appendChild(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement("div");
    card.className = "hist-card";
    card.innerHTML = `
      <img src="${item.dataUrl}" class="hist-thumb" alt="" />
      <div class="hist-meta">
        <span class="hist-title">${item.title}</span>
        <button class="hist-del" title="${ISHOT_I18N[currentLang].deleteItem}">✕</button>
      </div>
    `;
    card.querySelector(".hist-thumb").addEventListener("click", () => {
      setActiveImage(item.dataUrl, item.title, item.url, false);
    });
    card.querySelector(".hist-del").addEventListener("click", async (e) => {
      e.stopPropagation();
      await deleteHistoryCapture(item.id);
      await renderHistoryList();
    });
    listEl.appendChild(card);
  }
}

function renderBatchStrip() {
  const strip = document.getElementById("batchStrip");
  if (!batchItems.length) {
    strip.classList.add("hidden");
    return;
  }
  strip.classList.remove("hidden");
  strip.innerHTML = "";
  batchItems.forEach((item, idx) => {
    const pill = document.createElement("button");
    pill.className = "batch-tab-pill" + (idx === activeBatchIndex ? " active" : "");
    pill.textContent = `${idx + 1}. ${item.title}`;
    pill.addEventListener("click", async () => {
      activeBatchIndex = idx;
      renderBatchStrip();
      await setActiveImage(item.dataUrl, item.title, item.url, false);
    });
    strip.appendChild(pill);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const savedLang = await getAppLang();
  applyLanguage(savedLang);

  document.getElementById("langToggle").addEventListener("click", async () => {
    const next = currentLang === "en" ? "fa" : "en";
    await setAppLang(next);
    applyLanguage(next);
    await renderHistoryList();
  });

  // Tool selection
  document.querySelectorAll(".tool-btn[data-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTool = btn.getAttribute("data-tool");
    });
  });

  document.getElementById("colorPicker").addEventListener("input", (e) => {
    strokeColor = e.target.value;
  });

  document.getElementById("strokeWidth").addEventListener("change", (e) => {
    strokeSize = Number(e.target.value);
  });

  document.getElementById("btnUndo").addEventListener("click", () => {
    if (!annotations.length) return;
    redoStack.push(annotations.pop());
    redraw();
  });

  document.getElementById("btnRedo").addEventListener("click", () => {
    if (!redoStack.length) return;
    annotations.push(redoStack.pop());
    redraw();
  });

  document.getElementById("btnReset").addEventListener("click", () => {
    annotations = [];
    redoStack = [];
    stepCounter = 1;
    redraw();
  });

  document.getElementById("btnToggleFrame").addEventListener("click", (e) => {
    frameEnabled = !frameEnabled;
    e.currentTarget.classList.toggle("active", frameEnabled);
    redraw();
  });

  // Canvas drawing handlers
  canvas.addEventListener("mousedown", (e) => {
    if (!baseImage) return;
    const pt = getCanvasCoords(e);

    if (activeTool === "step") {
      annotations.push({
        type: "step",
        x: pt.x,
        y: pt.y,
        num: stepCounter++,
        color: strokeColor,
        size: strokeSize
      });
      redoStack = [];
      redraw();
      return;
    }

    if (activeTool === "text") {
      const txt = prompt(ISHOT_I18N[currentLang].enterTextPrompt);
      if (txt && txt.trim()) {
        annotations.push({
          type: "text",
          x: pt.x,
          y: pt.y,
          text: txt.trim(),
          color: strokeColor,
          size: strokeSize
        });
        redoStack = [];
        redraw();
      }
      return;
    }

    isDrawing = true;
    if (activeTool === "rect" || activeTool === "blur") {
      currentDraft = { type: activeTool, x: pt.x, y: pt.y, w: 0, h: 0, color: strokeColor, size: strokeSize };
    } else if (activeTool === "arrow") {
      currentDraft = { type: "arrow", x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, color: strokeColor, size: strokeSize };
    } else if (activeTool === "pen") {
      currentDraft = { type: "pen", points: [pt], color: strokeColor, size: strokeSize };
    }
  });

  canvas.addEventListener("mousemove", (e) => {
    if (!isDrawing || !currentDraft) return;
    const pt = getCanvasCoords(e);
    if (currentDraft.type === "rect" || currentDraft.type === "blur") {
      currentDraft.w = pt.x - currentDraft.x;
      currentDraft.h = pt.y - currentDraft.y;
    } else if (currentDraft.type === "arrow") {
      currentDraft.x2 = pt.x;
      currentDraft.y2 = pt.y;
    } else if (currentDraft.type === "pen") {
      currentDraft.points.push(pt);
    }
    redraw();
  });

  window.addEventListener("mouseup", () => {
    if (!isDrawing || !currentDraft) return;
    isDrawing = false;
    annotations.push(currentDraft);
    currentDraft = null;
    redoStack = [];
    redraw();
  });

  // Keyboard Undo/Redo
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) {
        if (redoStack.length) {
          annotations.push(redoStack.pop());
          redraw();
        }
      } else if (annotations.length) {
        redoStack.push(annotations.pop());
        redraw();
      }
    }
  });

  // Copy to Clipboard
  document.getElementById("btnCopy").addEventListener("click", async () => {
    const out = buildFinalOutputCanvas();
    if (!out) return;
    const blob = await new Promise((r) => out.toBlob(r, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    showToast(ISHOT_I18N[currentLang].copiedClipboard);
  });

  // Image downloads
  function downloadFormat(mime, ext, quality = 0.94) {
    const out = buildFinalOutputCanvas();
    if (!out) return;
    const dataUrl = out.toDataURL(mime, quality);
    chrome.downloads.download({
      url: dataUrl,
      filename: `iShot_${Date.now()}.${ext}`,
      saveAs: false
    });
  }

  document.getElementById("btnPng").addEventListener("click", () => downloadFormat("image/png", "png"));
  document.getElementById("btnJpg").addEventListener("click", () => downloadFormat("image/jpeg", "jpg", 0.92));
  document.getElementById("btnWebp").addEventListener("click", () => downloadFormat("image/webp", "webp", 0.92));

  // PDF Exports
  async function exportPdf(mode) {
    let canvasesToExport = [];
    if (batchItems.length > 1) {
      for (const item of batchItems) {
        const img = await loadImage(item.dataUrl);
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        canvasesToExport.push(c);
      }
    } else {
      const out = buildFinalOutputCanvas();
      if (out) canvasesToExport.push(out);
    }
    if (!canvasesToExport.length) return;

    const pdfBlob = buildPdfBlobFromCanvases(canvasesToExport, mode);
    const url = URL.createObjectURL(pdfBlob);
    chrome.downloads.download({
      url,
      filename: `iShot_${Date.now()}.pdf`,
      saveAs: false
    });
  }

  document.getElementById("btnPdfFit").addEventListener("click", () => exportPdf("fit"));
  document.getElementById("btnPdfA4").addEventListener("click", () => exportPdf("a4"));

  document.getElementById("btnPrint").addEventListener("click", () => {
    const out = buildFinalOutputCanvas();
    if (!out) return;
    const win = window.open("", "_blank");
    win.document.write(`<img src="${out.toDataURL("image/png")}" style="max-width:100%;" onload="window.print();window.close();" />`);
  });

  document.getElementById("btnClearHistory").addEventListener("click", async () => {
    await clearAllHistoryCaptures();
    await renderHistoryList();
  });

  // Load initial pending capture or history
  const params = new URLSearchParams(location.search);
  const mode = params.get("mode");
  const pendingRes = await chrome.storage.local.get(["ishot_pending"]);
  const pending = pendingRes.ishot_pending;

  if (mode === "single" && pending && pending.dataUrl) {
    await chrome.storage.local.remove(["ishot_pending"]);
    await setActiveImage(pending.dataUrl, pending.title, pending.url, true);
  } else if (mode === "stitch" && pending && pending.slices) {
    await chrome.storage.local.remove(["ishot_pending"]);
    const stitchedUrl = await stitchSlicesToDataUrl(pending.meta, pending.slices);
    await setActiveImage(stitchedUrl, pending.title, pending.url, true);
  } else if (mode === "batch" && pending && pending.items && pending.items.length) {
    await chrome.storage.local.remove(["ishot_pending"]);
    batchItems = pending.items;
    activeBatchIndex = 0;
    renderBatchStrip();
    await setActiveImage(batchItems[0].dataUrl, batchItems[0].title, batchItems[0].url, true);
  } else {
    await renderHistoryList();
    const all = await getAllHistoryCaptures();
    if (all.length) {
      await setActiveImage(all[0].dataUrl, all[0].title, all[0].url, false);
    }
  }
});
