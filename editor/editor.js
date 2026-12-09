// iShot Studio Editor & High-Quality Export Engine — by iMonZ
let currentLang = "en";
let baseImage = null;
let currentSourceLabel = "";
let currentUrl = "";
let multiPages = null;
let activeRecordId = null;

let activeTool = "rect";
let strokeColor = "#EF4444";
let strokeSize = 4;
let frameEnabled = false;

let annotations = [];
let redoStack = [];
let stepCounter = 1;

let isDrawing = false;
let draftShape = null;

const canvas = document.getElementById("editor-canvas");
const ctx = canvas.getContext("2d");

document.addEventListener("DOMContentLoaded", async () => {
  currentLang = await getSavedLanguage();
  applyEditorLanguage(currentLang);

  document.getElementById("lang-toggle").addEventListener("click", async () => {
    currentLang = currentLang === "en" ? "fa" : "en";
    await setSavedLanguage(currentLang);
    applyEditorLanguage(currentLang);
    updateHeaderBadges();
    await renderHistorySidebar();
  });

  // Guide Modal
  const guideModal = document.getElementById("editor-guide-modal");
  document.getElementById("editor-guide-btn").addEventListener("click", () => {
    guideModal.hidden = false;
  });
  document.getElementById("ed-guide-close-x").addEventListener("click", () => {
    guideModal.hidden = true;
  });
  document.getElementById("ed-guide-done-btn").addEventListener("click", () => {
    guideModal.hidden = true;
  });
  guideModal.addEventListener("click", (e) => {
    if (e.target === guideModal) guideModal.hidden = true;
  });

  document.querySelectorAll(".tool-btn[data-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTool = btn.dataset.tool;
    });
  });

  document.getElementById("stroke-color").addEventListener("input", (e) => {
    strokeColor = e.target.value;
  });

  document.getElementById("stroke-size").addEventListener("input", (e) => {
    strokeSize = parseInt(e.target.value, 10) || 4;
  });

  document.getElementById("btn-undo").addEventListener("click", () => {
    if (annotations.length > 0) {
      redoStack.push(annotations.pop());
      if (stepCounter > 1) stepCounter--;
      redrawCanvas();
    }
  });

  document.getElementById("btn-redo").addEventListener("click", () => {
    if (redoStack.length > 0) {
      const item = redoStack.pop();
      annotations.push(item);
      if (item.type === "step") stepCounter++;
      redrawCanvas();
    }
  });

  document.getElementById("btn-clear").addEventListener("click", () => {
    annotations = [];
    redoStack = [];
    stepCounter = 1;
    redrawCanvas();
  });

  document.getElementById("btn-frame").addEventListener("click", () => {
    frameEnabled = !frameEnabled;
    document.getElementById("btn-frame").classList.toggle("active", frameEnabled);
    redrawCanvas();
  });

  canvas.addEventListener("mousedown", onCanvasMouseDown);
  canvas.addEventListener("mousemove", onCanvasMouseMove);
  window.addEventListener("mouseup", onCanvasMouseUp);

  document.getElementById("btn-copy").addEventListener("click", copyFinalImageToClipboard);
  document.getElementById("btn-png").addEventListener("click", () => exportRaster("png", 1.0));
  document.getElementById("btn-jpg").addEventListener("click", () => exportRaster("jpeg", 0.98));
  document.getElementById("btn-webp").addEventListener("click", () => exportRaster("webp", 0.98));
  document.getElementById("btn-pdf-fit").addEventListener("click", () => exportPdf("fit"));
  document.getElementById("btn-pdf-a4").addEventListener("click", () => exportPdf("a4"));
  document.getElementById("btn-print").addEventListener("click", printFinalImage);

  document.getElementById("btn-clear-history").addEventListener("click", async () => {
    await clearAllCaptures();
    await renderHistorySidebar();
  });

  await loadInitialCapture();
  await renderHistorySidebar();
});

function applyEditorLanguage(lang) {
  const t = ISHOT_I18N[lang] || ISHOT_I18N.en;
  document.documentElement.lang = lang;
  document.documentElement.dir = t.dir;

  document.getElementById("editor-app-title").textContent = t.editorAppTitle;
  document.getElementById("lang-toggle").textContent = t.langBtn;
  document.getElementById("editor-guide-label").textContent = t.guideBtn;

  document.getElementById("lbl-rect").textContent = t.toolRect;
  document.getElementById("lbl-arrow").textContent = t.toolArrow;
  document.getElementById("lbl-pen").textContent = t.toolPen;
  document.getElementById("lbl-blur").textContent = t.toolBlur;
  document.getElementById("lbl-step").textContent = t.toolStep;
  document.getElementById("lbl-text").textContent = t.toolText;

  document.getElementById("lbl-color").textContent = t.colorLabel;
  document.getElementById("lbl-size").textContent = t.sizeLabel;
  document.getElementById("lbl-undo").textContent = t.undo;
  document.getElementById("lbl-redo").textContent = t.redo;
  document.getElementById("lbl-clear").textContent = t.clear;
  document.getElementById("lbl-frame").textContent = t.frameToggle;

  document.getElementById("lbl-copy").textContent = t.copyImg;
  document.getElementById("lbl-png").textContent = t.exportPng;
  document.getElementById("lbl-jpg").textContent = t.exportJpg;
  document.getElementById("lbl-webp").textContent = t.exportWebp;
  document.getElementById("lbl-pdf-fit").textContent = t.exportPdfFit;
  document.getElementById("lbl-pdf-a4").textContent = t.exportPdfA4;
  document.getElementById("lbl-print").textContent = t.printBtn;

  document.getElementById("history-title").textContent = t.historyTitle;
  document.getElementById("btn-clear-history").textContent = t.clearHistory;
  document.getElementById("made-by-prefix").textContent = t.madeByPrefix;
  document.getElementById("brand-link").textContent = t.brandName;

  // Populate Guide Modal
  document.getElementById("ed-guide-title").textContent = t.guideTitle;
  document.getElementById("ed-guide-subtitle").textContent = t.guideSubtitle;
  document.getElementById("ed-guide-privacy-title").textContent = t.guidePrivacyTitle;
  document.getElementById("ed-guide-privacy-desc").textContent = t.guidePrivacyDesc;
  document.getElementById("ed-guide-done-btn").textContent = t.guideClose;

  const listEl = document.getElementById("ed-guide-items");
  listEl.innerHTML = "";
  t.guideItems.forEach((item) => {
    const div = document.createElement("div");
    div.className = "guide-item";
    div.innerHTML = `<h3>${item.title}</h3><p>${item.desc}</p>`;
    listEl.appendChild(div);
  });
}

function extractCleanDomain(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname) return u.hostname.replace(/^www\./, "");
  } catch (e) {}
  return "";
}

function updateHeaderBadges() {
  const t = ISHOT_I18N[currentLang] || ISHOT_I18N.en;
  const dimsEl = document.getElementById("capture-dims");
  const srcEl = document.getElementById("capture-source");

  if (baseImage) {
    dimsEl.textContent = `${baseImage.naturalWidth || baseImage.width} × ${baseImage.naturalHeight || baseImage.height} px`;
  } else {
    dimsEl.textContent = "1280 × 720 px";
  }

  if (multiPages && multiPages.length > 1) {
    srcEl.textContent = `${multiPages.length} ${t.tabsCountSuffix}`;
  } else if (currentSourceLabel) {
    srcEl.textContent = currentSourceLabel;
  } else {
    srcEl.textContent = t.readyStatus;
  }
}

async function loadInitialCapture() {
  const state = await chrome.storage.local.get(["ishot_active_capture_id", "ishot_multi_pages"]);
  multiPages = state.ishot_multi_pages || null;
  const records = await getAllCaptures(24);

  let target = null;
  if (state.ishot_active_capture_id) {
    target = records.find((r) => r.id === state.ishot_active_capture_id);
  }
  if (!target && records.length > 0) {
    target = records[0];
  }

  if (target) {
    await loadRecordIntoCanvas(target);
  } else {
    createBlankWelcomeCanvas();
  }
}

function createBlankWelcomeCanvas() {
  const temp = document.createElement("canvas");
  temp.width = 1280;
  temp.height = 720;
  const tctx = temp.getContext("2d");
  tctx.fillStyle = "#F8FAFC";
  tctx.fillRect(0, 0, 1280, 720);
  tctx.fillStyle = "#64748B";
  tctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
  tctx.textAlign = "center";
  tctx.fillText("iShot — Capture any page with Alt+S or Alt+F", 640, 360);

  const img = new Image();
  img.onload = () => {
    baseImage = img;
    currentSourceLabel = "";
    currentUrl = "";
    updateHeaderBadges();
    redrawCanvas();
  };
  img.src = temp.toDataURL("image/png");
}

async function loadRecordIntoCanvas(rec) {
  activeRecordId = rec.id;
  currentUrl = rec.url || "";
  currentSourceLabel = extractCleanDomain(rec.url) || "";
  annotations = [];
  redoStack = [];
  stepCounter = 1;

  const img = new Image();
  img.onload = () => {
    baseImage = img;
    updateHeaderBadges();
    redrawCanvas();
  };
  img.src = rec.dataUrl;
}

function buildCompositedCanvas() {
  if (!baseImage) return canvas;

  const work = document.createElement("canvas");
  work.width = baseImage.naturalWidth || baseImage.width;
  work.height = baseImage.naturalHeight || baseImage.height;
  const wctx = work.getContext("2d");
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = "high";
  wctx.drawImage(baseImage, 0, 0);

  const allShapes = draftShape ? [...annotations, draftShape] : annotations;
  for (const item of allShapes) {
    renderAnnotationItem(wctx, work, item);
  }

  if (frameEnabled && typeof wrapWithBrowserFrame === "function") {
    return wrapWithBrowserFrame(work, currentUrl);
  }
  return work;
}

function redrawCanvas() {
  const finalCanvas = buildCompositedCanvas();
  canvas.width = finalCanvas.width;
  canvas.height = finalCanvas.height;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(finalCanvas, 0, 0);
}

function renderAnnotationItem(c, sourceCanvas, item) {
  c.save();
  c.strokeStyle = item.color;
  c.fillStyle = item.color;
  c.lineWidth = item.size;
  c.lineCap = "round";
  c.lineJoin = "round";

  if (item.type === "rect") {
    c.strokeRect(item.x, item.y, item.w, item.h);
  } else if (item.type === "arrow") {
    drawArrow(c, item.x1, item.y1, item.x2, item.y2, item.size);
  } else if (item.type === "pen") {
    if (item.points && item.points.length > 1) {
      c.beginPath();
      c.moveTo(item.points[0].x, item.points[0].y);
      for (let i = 1; i < item.points.length; i++) {
        c.lineTo(item.points[i].x, item.points[i].y);
      }
      c.stroke();
    }
  } else if (item.type === "blur") {
    const bx = Math.max(0, Math.round(Math.min(item.x, item.x + item.w)));
    const by = Math.max(0, Math.round(Math.min(item.y, item.y + item.h)));
    const bw = Math.abs(Math.round(item.w));
    const bh = Math.abs(Math.round(item.h));
    if (bw > 4 && bh > 4) {
      const pixelSize = 14;
      const tmp = document.createElement("canvas");
      tmp.width = Math.max(1, Math.ceil(bw / pixelSize));
      tmp.height = Math.max(1, Math.ceil(bh / pixelSize));
      const tctx = tmp.getContext("2d");
      tctx.drawImage(sourceCanvas, bx, by, bw, bh, 0, 0, tmp.width, tmp.height);
      c.imageSmoothingEnabled = false;
      c.drawImage(tmp, 0, 0, tmp.width, tmp.height, bx, by, bw, bh);
      c.imageSmoothingEnabled = true;
    }
  } else if (item.type === "step") {
    const r = 17 + item.size;
    c.beginPath();
    c.arc(item.x, item.y, r, 0, Math.PI * 2);
    c.fillStyle = item.color;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = "#FFFFFF";
    c.stroke();

    c.fillStyle = "#FFFFFF";
    c.font = `800 ${Math.round(r * 1.05)}px "Plus Jakarta Sans", sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(item.num), item.x, item.y + 1);
  } else if (item.type === "text") {
    const fontSize = 18 + item.size * 2;
    c.font = `700 ${fontSize}px "Vazirmatn", "Plus Jakarta Sans", sans-serif`;
    c.fillStyle = item.color;
    c.fillText(item.text, item.x, item.y);
  }
  c.restore();
}

function drawArrow(c, x1, y1, x2, y2, size) {
  const headLen = 14 + size * 2.2;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();

  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  c.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  c.closePath();
  c.fill();
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

function onCanvasMouseDown(e) {
  const pos = getCanvasCoords(e);
  if (activeTool === "step") {
    annotations.push({
      type: "step",
      x: pos.x,
      y: pos.y,
      num: stepCounter++,
      color: strokeColor,
      size: strokeSize
    });
    redoStack = [];
    redrawCanvas();
    return;
  }

  if (activeTool === "text") {
    const t = ISHOT_I18N[currentLang] || ISHOT_I18N.en;
    const txt = prompt(t.enterTextPrompt, t.defaultTextSample);
    if (txt && txt.trim()) {
      annotations.push({
        type: "text",
        x: pos.x,
        y: pos.y,
        text: txt.trim(),
        color: strokeColor,
        size: strokeSize
      });
      redoStack = [];
      redrawCanvas();
    }
    return;
  }

  isDrawing = true;
  if (activeTool === "rect" || activeTool === "blur") {
    draftShape = { type: activeTool, x: pos.x, y: pos.y, w: 0, h: 0, color: strokeColor, size: strokeSize };
  } else if (activeTool === "arrow") {
    draftShape = { type: "arrow", x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y, color: strokeColor, size: strokeSize };
  } else if (activeTool === "pen") {
    draftShape = { type: "pen", points: [pos], color: strokeColor, size: strokeSize };
  }
}

function onCanvasMouseMove(e) {
  if (!isDrawing || !draftShape) return;
  const pos = getCanvasCoords(e);
  if (draftShape.type === "rect" || draftShape.type === "blur") {
    draftShape.w = pos.x - draftShape.x;
    draftShape.h = pos.y - draftShape.y;
  } else if (draftShape.type === "arrow") {
    draftShape.x2 = pos.x;
    draftShape.y2 = pos.y;
  } else if (draftShape.type === "pen") {
    draftShape.points.push(pos);
  }
  redrawCanvas();
}

function onCanvasMouseUp() {
  if (!isDrawing) return;
  isDrawing = false;
  if (draftShape) {
    annotations.push(draftShape);
    redoStack = [];
    draftShape = null;
    redrawCanvas();
  }
}

async function copyFinalImageToClipboard() {
  const out = buildCompositedCanvas();
  out.toBlob(async (blob) => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast(ISHOT_I18N[currentLang].copiedToast);
    } catch (e) {
      exportRaster("png", 1.0);
    }
  }, "image/png");
}

function exportRaster(fmt, quality) {
  const out = buildCompositedCanvas();
  const mime = fmt === "jpeg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
  const ext = fmt === "jpeg" ? "jpg" : fmt;
  const dataUrl = out.toDataURL(mime, quality);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `iShot_${Date.now()}.${ext}`;
  a.click();
}

async function exportPdf(mode) {
  const pages =
    multiPages && multiPages.length > 1
      ? multiPages
      : [{ dataUrl: buildCompositedCanvas().toDataURL("image/png"), title: "iShot Capture" }];

  const blob = await buildPdfBlobFromImages(pages, mode);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `iShot_${mode.toUpperCase()}_${Date.now()}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function printFinalImage() {
  const dataUrl = buildCompositedCanvas().toDataURL("image/png");
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <html>
      <head><title>iShot Print</title></head>
      <body style="margin:0;display:flex;justify-content:center;align-items:center;">
        <img src="${dataUrl}" style="max-width:100%;height:auto;" onload="window.print();window.close();" />
      </body>
    </html>
  `);
  win.document.close();
}

async function renderHistorySidebar() {
  const list = document.getElementById("history-list");
  const t = ISHOT_I18N[currentLang] || ISHOT_I18N.en;
  const records = await getAllCaptures(24);

  if (!records || records.length === 0) {
    list.innerHTML = `<div class="empty-history">${t.emptyHistory}</div>`;
    return;
  }

  list.innerHTML = "";
  for (const rec of records) {
    const item = document.createElement("div");
    item.className = `history-item ${rec.id === activeRecordId ? "active" : ""}`;
    const timeStr = new Date(rec.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const domain = extractCleanDomain(rec.url) || `${rec.width}×${rec.height}`;
    item.innerHTML = `
      <img class="history-thumb" src="${rec.dataUrl}" alt="Capture" />
      <div class="history-meta">
        <span>${domain} • ${timeStr}</span>
        <button class="history-del">${t.deleteItem}</button>
      </div>
    `;
    item.addEventListener("click", async (e) => {
      if (e.target.classList.contains("history-del")) return;
      multiPages = null;
      await loadRecordIntoCanvas(rec);
      await renderHistorySidebar();
    });
    item.querySelector(".history-del").addEventListener("click", async (e) => {
      e.stopPropagation();
      await deleteCaptureById(rec.id);
      await renderHistorySidebar();
    });
    list.appendChild(item);
  }
}

function showToast(msg) {
  const el = document.getElementById("toast-msg");
  el.textContent = msg;
  el.hidden = false;
  setTimeout(() => {
    el.hidden = true;
  }, 2400);
}
