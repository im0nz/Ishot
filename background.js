// iShot Background Service Worker (Manifest V3) — by iMonZ
if (typeof importScripts === "function") {
  importScripts("utils/i18n.js", "utils/storage.js");
}

const CTX_IDS = {
  PARENT: "ishot-parent",
  AREA: "ishot-area",
  FULL: "ishot-full",
  VISIBLE: "ishot-visible",
  DELAY: "ishot-delay",
  TABS_PDF: "ishot-tabs-pdf",
  EDITOR: "ishot-editor"
};

let contextMenuLock = Promise.resolve();
let lastCaptureTimestamp = 0;
const MIN_CAPTURE_INTERVAL_MS = 620;
const MAX_CANVAS_DIMENSION = 16000;

async function flashWarningBadge(tabId) {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: "#DC2626", tabId });
    await chrome.action.setBadgeText({ text: "!", tabId });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: "", tabId }).catch(() => {});
    }, 2200);
  } catch (e) {}
}

async function getCommandShortcutMap() {
  const map = {};
  try {
    if (chrome.commands && chrome.commands.getAll) {
      const cmds = await chrome.commands.getAll();
      for (const c of cmds) {
        if (c && c.name) map[c.name] = c.shortcut || "";
      }
    }
  } catch (e) {}
  return map;
}

async function captureVisibleTabSafe(windowId) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const now = Date.now();
    const elapsed = now - lastCaptureTimestamp;
    if (elapsed < MIN_CAPTURE_INTERVAL_MS) {
      await sleep(MIN_CAPTURE_INTERVAL_MS - elapsed);
    }
    try {
      lastCaptureTimestamp = Date.now();
      return windowId == null
        ? await chrome.tabs.captureVisibleTab({ format: "png" })
        : await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
    } catch (err) {
      const msg = err && err.message ? err.message : "";
      if (msg.includes("MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND") && attempt < 3) {
        await sleep(700 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
}

function setupContextMenus() {
  contextMenuLock = contextMenuLock.then(async () => {
    try {
      const lang = await getSavedLanguage();
      const t = ISHOT_I18N[lang] || ISHOT_I18N.en;
      const shortcuts = await getCommandShortcutMap();

      const fmtLabel = (base, cmdName) => {
        const sc = shortcuts[cmdName];
        return sc ? `${base} (${sc})` : base;
      };

      await new Promise((resolve) => chrome.contextMenus.removeAll(resolve));

      chrome.contextMenus.create({
        id: CTX_IDS.PARENT,
        title: t.ctxParent,
        contexts: ["page", "selection", "image", "link"]
      });

      const items = [
        { id: CTX_IDS.AREA, title: fmtLabel(t.ctxArea, "capture-area") },
        { id: CTX_IDS.FULL, title: fmtLabel(t.ctxFull, "capture-full") },
        { id: CTX_IDS.VISIBLE, title: fmtLabel(t.ctxVisible, "capture-visible") },
        { id: CTX_IDS.DELAY, title: t.ctxDelay },
        { id: "ishot-sep-1", type: "separator" },
        { id: CTX_IDS.TABS_PDF, title: t.ctxTabsPdf },
        { id: CTX_IDS.EDITOR, title: t.ctxEditor }
      ];

      for (const item of items) {
        if (item.type === "separator") {
          chrome.contextMenus.create({
            id: item.id,
            parentId: CTX_IDS.PARENT,
            type: "separator",
            contexts: ["page", "selection", "image", "link"]
          });
        } else {
          chrome.contextMenus.create({
            id: item.id,
            parentId: CTX_IDS.PARENT,
            title: item.title,
            contexts: ["page", "selection", "image", "link"]
          });
        }
      }
    } catch (err) {
      // Ignore transient registration errors
    }
  });
  return contextMenuLock;
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
});

chrome.runtime.onStartup.addListener(() => {
  setupContextMenus();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.ishot_lang) {
    setupContextMenus();
  }
});

// Handle Right-Click Context Menu Actions
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    const targetTab = tab && tab.id ? tab : await getActiveTab();
    if (!targetTab) return;
    if (info.menuItemId === CTX_IDS.TABS_PDF) {
      await captureAllOpenTabsForPdf();
      return;
    }
    if (info.menuItemId === CTX_IDS.EDITOR) {
      await openEditorPage();
      return;
    }
    if (isRestrictedUrl(targetTab.url)) {
      await flashWarningBadge(targetTab.id);
      return;
    }
    switch (info.menuItemId) {
      case CTX_IDS.AREA:
        await startAreaSelection(targetTab);
        break;
      case CTX_IDS.FULL:
        await captureFullScrollingPage(targetTab);
        break;
      case CTX_IDS.VISIBLE:
        await captureVisibleTabOnly(targetTab);
        break;
      case CTX_IDS.DELAY:
        setTimeout(() => {
          captureVisibleTabOnly(targetTab).catch(() => {});
        }, 3000);
        break;
    }
  } catch (err) {
    console.error("iShot contextMenu error:", err);
  }
});

// Handle Keyboard Shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  try {
    const tab = await getActiveTab();
    if (!tab) return;
    if (isRestrictedUrl(tab.url)) {
      await flashWarningBadge(tab.id);
      return;
    }
    if (command === "capture-area") {
      await startAreaSelection(tab);
    } else if (command === "capture-full") {
      await captureFullScrollingPage(tab);
    } else if (command === "capture-visible") {
      await captureVisibleTabOnly(tab);
    }
  } catch (err) {
    console.error("iShot command error:", err);
  }
});

// Handle Messages from Popup, Content Script & Editor
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.action === "start-area") {
        const tab = await getActiveTab();
        if (!tab || isRestrictedUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await startAreaSelection(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "capture-visible") {
        const tab = await getActiveTab();
        if (!tab || isRestrictedUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await captureVisibleTabOnly(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "capture-full") {
        const tab = await getActiveTab();
        if (!tab || isRestrictedUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await captureFullScrollingPage(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "capture-all-tabs-pdf") {
        const done = await captureAllOpenTabsForPdf();
        sendResponse(done === false ? { ok: false, error: "permission" } : { ok: true });
      } else if (msg.action === "open-editor") {
        await openEditorPage();
        sendResponse({ ok: true });
      } else if (msg.action === "grab-viewport-for-crop") {
        const winId = sender.tab ? sender.tab.windowId : null;
        const dataUrl = await captureVisibleTabSafe(winId);
        sendResponse({ ok: true, dataUrl });
      } else if (msg.action === "finalize-capture") {
        const tab = sender.tab || (await getActiveTab());
        const cleanLabel = formatCleanSourceLabel(tab ? tab.url : "", msg.mode || "area");
        const id = await saveCaptureRecord({
          dataUrl: msg.dataUrl,
          title: cleanLabel,
          url: tab ? tab.url : "",
          mode: msg.mode || "area",
          width: msg.width || 0,
          height: msg.height || 0
        });
        await chrome.storage.local.set({
          ishot_active_capture_id: id,
          ishot_multi_pages: null,
          ishot_toast_notice: msg.toastNotice || ""
        });
        await openEditorPage();
        sendResponse({ ok: true });
      } else if (msg.action === "download-direct") {
        await chrome.downloads.download({
          url: msg.dataUrl,
          filename: msg.filename || `iShot_${Date.now()}.png`,
          saveAs: false
        });
        sendResponse({ ok: true });
      }
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
  })();
  return true;
});

function formatCleanSourceLabel(url, mode = "capture") {
  if (url) {
    try {
      const u = new URL(url);
      if (u.hostname) return u.hostname.replace(/^www\./, "");
    } catch (e) {}
  }
  return `iShot (${mode})`;
}

function isRestrictedUrl(url) {
  if (!url) return true;
  return (
    url.startsWith("chrome://") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("moz-extension://") ||
    url.startsWith("edge://") ||
    url.startsWith("opera://") ||
    url.startsWith("brave://") ||
    url.startsWith("about:") ||
    url.startsWith("view-source:") ||
    url.startsWith("https://chrome.google.com/webstore") ||
    url.startsWith("https://chromewebstore.google.com") ||
    url.startsWith("https://addons.mozilla.org") ||
    url.startsWith("https://microsoftedge.microsoft.com/addons")
  );
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tabs && tabs.length > 0) return tabs[0];
  const fallback = await chrome.tabs.query({ active: true, currentWindow: true });
  return fallback[0] || null;
}

async function openEditorPage() {
  const url = chrome.runtime.getURL("editor/editor.html");
  const existing = await chrome.tabs.query({ url });
  if (existing && existing.length > 0) {
    if (existing[0].windowId) {
      await chrome.windows.update(existing[0].windowId, { focused: true }).catch(() => {});
    }
    await chrome.tabs.update(existing[0].id, { active: true });
    await chrome.tabs.reload(existing[0].id);
  } else {
    await chrome.tabs.create({ url });
  }
}

async function startAreaSelection(tab) {
  if (!tab || isRestrictedUrl(tab.url)) return;
  const lang = await getSavedLanguage();

  // Check if selector is already active on this tab; if so, toggle it off cleanly
  try {
    const [{ result: alreadyActive }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => Boolean(window.__ishotSelectorActive)
    });
    if (alreadyActive) {
      await chrome.tabs.sendMessage(tab.id, { action: "cancel-selector" }).catch(() => {});
      return;
    }
  } catch (e) {}

  await chrome.scripting.insertCSS({
    target: { tabId: tab.id },
    files: ["content/selector.css"]
  });
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["utils/i18n.js", "utils/frame-renderer.js", "content/selector.js"]
  });
  await chrome.tabs.sendMessage(tab.id, { action: "init-selector", lang });
}

async function captureVisibleTabOnly(tab) {
  if (!tab || isRestrictedUrl(tab.url)) return;
  await sleep(140);
  const dataUrl = await captureVisibleTabSafe(tab.windowId);
  const dims = await getImageDimensionsFromDataUrl(dataUrl);
  const cleanLabel = formatCleanSourceLabel(tab.url, "visible");
  const id = await saveCaptureRecord({
    dataUrl,
    title: cleanLabel,
    url: tab.url || "",
    mode: "visible",
    width: dims.width,
    height: dims.height
  });
  await chrome.storage.local.set({
    ishot_active_capture_id: id,
    ishot_multi_pages: null,
    ishot_toast_notice: ""
  });
  await openEditorPage();
}

async function captureFullScrollingPage(tab) {
  if (!tab || isRestrictedUrl(tab.url)) return;

  const [{ result: metrics }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const origX = window.scrollX;
      const origY = window.scrollY;
      const origHtmlBehavior = document.documentElement ? document.documentElement.style.scrollBehavior : "";
      const origBodyBehavior = document.body ? document.body.style.scrollBehavior : "";
      if (document.documentElement) document.documentElement.style.scrollBehavior = "auto";
      if (document.body) document.body.style.scrollBehavior = "auto";
      const dpr = window.devicePixelRatio || 1;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fullH = Math.max(
        document.body ? document.body.scrollHeight : 0,
        document.documentElement ? document.documentElement.scrollHeight : 0,
        vh
      );
      return { origX, origY, origHtmlBehavior, origBodyBehavior, dpr, vw, vh, fullH };
    }
  });

  const maxAllowedCssHeight = 24000;
  let targetTotalHeight = Math.min(metrics.fullH, maxAllowedCssHeight);
  const slices = [];
  let y = 0;
  let prevScrollY = -1;

  try {
    while (y < targetTotalHeight) {
      const isFirst = y === 0;
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [y, isFirst],
        func: (scrollY, firstPass) => {
          window.scrollTo({ left: 0, top: scrollY, behavior: "instant" });
          if (!firstPass) {
            document.querySelectorAll("*").forEach((el) => {
              const st = window.getComputedStyle(el);
              if (
                (st.position === "fixed" || st.position === "sticky") &&
                el.offsetHeight > 0 &&
                el.offsetHeight < window.innerHeight * 0.45 &&
                !el.dataset.ishotHidden
              ) {
                el.dataset.ishotHidden = "1";
                el.dataset.ishotPrevVis = el.style.visibility || "";
                el.style.visibility = "hidden";
              }
            });
          }
        }
      });

      await sleep(640);

      const [{ result: actualPos }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const currentFullH = Math.max(
            document.body ? document.body.scrollHeight : 0,
            document.documentElement ? document.documentElement.scrollHeight : 0,
            window.innerHeight
          );
          return {
            scrollY: window.scrollY,
            vh: window.innerHeight,
            vw: window.innerWidth,
            fullH: currentFullH
          };
        }
      });

      targetTotalHeight = Math.min(Math.max(targetTotalHeight, actualPos.fullH), maxAllowedCssHeight);

      const dataUrl = await captureVisibleTabSafe(tab.windowId);
      slices.push({
        dataUrl,
        scrollY: actualPos.scrollY,
        vh: actualPos.vh,
        vw: actualPos.vw
      });

      if (actualPos.scrollY + actualPos.vh >= targetTotalHeight - 2) {
        break;
      }
      if (actualPos.scrollY === prevScrollY) {
        break;
      }
      prevScrollY = actualPos.scrollY;
      const nextY = actualPos.scrollY + actualPos.vh;
      if (nextY <= y) break;
      y = nextY;
    }
  } finally {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [metrics.origX, metrics.origY, metrics.origHtmlBehavior, metrics.origBodyBehavior],
      func: (ox, oy, htmlBehavior, bodyBehavior) => {
        document.querySelectorAll("[data-ishot-hidden='1']").forEach((el) => {
          el.style.visibility = el.dataset.ishotPrevVis || "";
          delete el.dataset.ishotHidden;
          delete el.dataset.ishotPrevVis;
        });
        window.scrollTo({ left: ox, top: oy, behavior: "instant" });
        if (document.documentElement) document.documentElement.style.scrollBehavior = htmlBehavior || "";
        if (document.body) document.body.style.scrollBehavior = bodyBehavior || "";
      }
    }).catch(() => {});
  }

  if (slices.length === 0) return;

  const stitchedDataUrl = await stitchSlicesInOffscreenCanvas(slices, metrics.dpr, targetTotalHeight);
  const dims = await getImageDimensionsFromDataUrl(stitchedDataUrl);
  const cleanLabel = formatCleanSourceLabel(tab.url, "full");

  const id = await saveCaptureRecord({
    dataUrl: stitchedDataUrl,
    title: cleanLabel,
    url: tab.url || "",
    mode: "full",
    width: dims.width,
    height: dims.height
  });

  await chrome.storage.local.set({
    ishot_active_capture_id: id,
    ishot_multi_pages: null,
    ishot_toast_notice: ""
  });

  await openEditorPage();
}

async function stitchSlicesInOffscreenCanvas(slices, dpr, totalCssHeight) {
  if (slices.length === 1) return slices[0].dataUrl;

  const firstBitmap = await dataUrlToImageBitmap(slices[0].dataUrl);
  const rawCanvasW = firstBitmap.width;
  const rawScale = rawCanvasW / slices[0].vw;

  const lastSlice = slices[slices.length - 1];
  const coveredCssHeight = Math.max(totalCssHeight, lastSlice.scrollY + lastSlice.vh);
  const rawCanvasH = Math.round(coveredCssHeight * rawScale);

  const downscale = Math.min(1, MAX_CANVAS_DIMENSION / rawCanvasW, MAX_CANVAS_DIMENSION / rawCanvasH);
  const canvasW = Math.max(1, Math.round(rawCanvasW * downscale));
  const canvasH = Math.max(1, Math.round(rawCanvasH * downscale));
  const effectiveScale = rawScale * downscale;

  const canvas = new OffscreenCanvas(canvasW, canvasH);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvasW, canvasH);

  for (let i = 0; i < slices.length; i++) {
    const sl = slices[i];
    const bmp = i === 0 ? firstBitmap : await dataUrlToImageBitmap(sl.dataUrl);
    const destY = Math.round(sl.scrollY * effectiveScale);
    const destW = Math.round(bmp.width * downscale);
    const destH = Math.round(bmp.height * downscale);
    ctx.drawImage(bmp, 0, destY, destW, destH);
    bmp.close();
  }

  const blob = await canvas.convertToBlob({ type: "image/png" });
  return await blobToDataUrl(blob);
}

async function ensureAllTabsAccess() {
  const perm = { origins: ["<all_urls>"] };
  try {
    if (await chrome.permissions.contains(perm)) return true;
    return await chrome.permissions.request(perm);
  } catch (e) {
    return false;
  }
}

async function waitForTabReady(tabId, maxWaitMs = 2400) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const info = await chrome.tabs.get(tabId);
      if (info && info.status === "complete") return;
    } catch (e) {
      return;
    }
    await sleep(180);
  }
}

async function captureAllOpenTabsForPdf() {
  if (!(await ensureAllTabsAccess())) return false;
  const tabs = await chrome.tabs.query({ lastFocusedWindow: true });
  const validTabs = tabs.filter((t) => !isRestrictedUrl(t.url));
  if (validTabs.length === 0) return;

  const originalActive = validTabs.find((t) => t.active) || validTabs[0];
  const pages = [];

  for (const t of validTabs) {
    try {
      const wasDiscarded = Boolean(t.discarded);
      await chrome.tabs.update(t.id, { active: true });
      if (wasDiscarded) {
        await waitForTabReady(t.id, 2600);
      }
      await sleep(640);
      const dataUrl = await captureVisibleTabSafe(t.windowId);
      pages.push({
        dataUrl,
        title: formatCleanSourceLabel(t.url, "tab"),
        url: t.url || ""
      });
    } catch (e) {}
  }

  if (originalActive) {
    try {
      await chrome.tabs.update(originalActive.id, { active: true });
    } catch (e) {}
  }

  if (pages.length > 0) {
    const firstDims = await getImageDimensionsFromDataUrl(pages[0].dataUrl);
    const id = await saveCaptureRecord({
      dataUrl: pages[0].dataUrl,
      title: `${pages.length} Tabs • PDF`,
      url: pages[0].url,
      mode: "tabs-pdf",
      width: firstDims.width,
      height: firstDims.height
    });

    await chrome.storage.local.set({
      ishot_active_capture_id: id,
      ishot_multi_pages: pages,
      ishot_toast_notice: ""
    });

    await openEditorPage();
  }
  return true;
}

async function getImageDimensionsFromDataUrl(dataUrl) {
  const bmp = await dataUrlToImageBitmap(dataUrl);
  const dims = { width: bmp.width, height: bmp.height };
  bmp.close();
  return dims;
}

async function dataUrlToImageBitmap(dataUrl) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return await createImageBitmap(blob);
}

function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
