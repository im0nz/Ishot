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

function setupContextMenus() {
  contextMenuLock = contextMenuLock.then(async () => {
    try {
      const lang = await getSavedLanguage();
      const t = ISHOT_I18N[lang] || ISHOT_I18N.en;

      await new Promise((resolve) => chrome.contextMenus.removeAll(resolve));

      chrome.contextMenus.create({
        id: CTX_IDS.PARENT,
        title: t.ctxParent,
        contexts: ["page", "selection", "image", "link"]
      });

      const items = [
        { id: CTX_IDS.AREA, title: t.ctxArea },
        { id: CTX_IDS.FULL, title: t.ctxFull },
        { id: CTX_IDS.VISIBLE, title: t.ctxVisible },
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
  const targetTab = tab && tab.id ? tab : await getActiveTab();
  switch (info.menuItemId) {
    case CTX_IDS.AREA:
      if (targetTab) await startAreaSelection(targetTab);
      break;
    case CTX_IDS.FULL:
      if (targetTab) await captureFullScrollingPage(targetTab);
      break;
    case CTX_IDS.VISIBLE:
      if (targetTab) await captureVisibleTabOnly(targetTab);
      break;
    case CTX_IDS.DELAY:
      if (targetTab) {
        setTimeout(() => captureVisibleTabOnly(targetTab), 3000);
      }
      break;
    case CTX_IDS.TABS_PDF:
      await captureAllOpenTabsForPdf();
      break;
    case CTX_IDS.EDITOR:
      await openEditorPage();
      break;
  }
});

// Handle Keyboard Shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  const tab = await getActiveTab();
  if (!tab) return;
  if (command === "capture-area") {
    await startAreaSelection(tab);
  } else if (command === "capture-full") {
    await captureFullScrollingPage(tab);
  } else if (command === "capture-visible") {
    await captureVisibleTabOnly(tab);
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
        await captureAllOpenTabsForPdf();
        sendResponse({ ok: true });
      } else if (msg.action === "open-editor") {
        await openEditorPage();
        sendResponse({ ok: true });
      } else if (msg.action === "grab-viewport-for-crop") {
        const winId = sender.tab ? sender.tab.windowId : null;
        const dataUrl = await chrome.tabs.captureVisibleTab(winId, { format: "png" });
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
          ishot_multi_pages: null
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
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function openEditorPage() {
  const url = chrome.runtime.getURL("editor/editor.html");
  const existing = await chrome.tabs.query({ url });
  if (existing && existing.length > 0) {
    await chrome.tabs.update(existing[0].id, { active: true });
    await chrome.tabs.reload(existing[0].id);
  } else {
    await chrome.tabs.create({ url });
  }
}

async function startAreaSelection(tab) {
  if (!tab || isRestrictedUrl(tab.url)) return;
  const lang = await getSavedLanguage();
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
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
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
    ishot_multi_pages: null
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
      const dpr = window.devicePixelRatio || 1;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fullH = Math.max(
        document.body ? document.body.scrollHeight : 0,
        document.documentElement ? document.documentElement.scrollHeight : 0,
        vh
      );
      return { origX, origY, dpr, vw, vh, fullH };
    }
  });

  const maxTotalHeight = Math.min(metrics.fullH, 24000);
  const slices = [];
  let y = 0;

  while (y < maxTotalHeight) {
    const isFirst = y === 0;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [y, isFirst],
      func: (scrollY, firstPass) => {
        window.scrollTo(0, scrollY);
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

    await sleep(340);

    const [{ result: actualPos }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({ scrollY: window.scrollY, vh: window.innerHeight, vw: window.innerWidth })
    });

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    slices.push({
      dataUrl,
      scrollY: actualPos.scrollY,
      vh: actualPos.vh,
      vw: actualPos.vw
    });

    if (actualPos.scrollY + actualPos.vh >= maxTotalHeight - 2) {
      break;
    }
    const nextY = actualPos.scrollY + actualPos.vh;
    if (nextY <= y) break;
    y = nextY;
  }

  // Restore scroll and sticky/fixed headers
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [metrics.origX, metrics.origY],
    func: (ox, oy) => {
      document.querySelectorAll("[data-ishot-hidden='1']").forEach((el) => {
        el.style.visibility = el.dataset.ishotPrevVis || "";
        delete el.dataset.ishotHidden;
        delete el.dataset.ishotPrevVis;
      });
      window.scrollTo(ox, oy);
    }
  });

  const stitchedDataUrl = await stitchSlicesInOffscreenCanvas(slices, metrics.dpr, maxTotalHeight);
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
    ishot_multi_pages: null
  });

  await openEditorPage();
}

async function stitchSlicesInOffscreenCanvas(slices, dpr, totalCssHeight) {
  if (slices.length === 1) return slices[0].dataUrl;

  const firstBitmap = await dataUrlToImageBitmap(slices[0].dataUrl);
  const canvasW = firstBitmap.width;
  const scale = canvasW / slices[0].vw;
  const canvasH = Math.round(totalCssHeight * scale);

  const canvas = new OffscreenCanvas(canvasW, canvasH);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvasW, canvasH);

  for (let i = 0; i < slices.length; i++) {
    const sl = slices[i];
    const bmp = i === 0 ? firstBitmap : await dataUrlToImageBitmap(sl.dataUrl);
    const destY = Math.round(sl.scrollY * scale);
    ctx.drawImage(bmp, 0, destY);
    bmp.close();
  }

  const blob = await canvas.convertToBlob({ type: "image/png" });
  return await blobToDataUrl(blob);
}

async function captureAllOpenTabsForPdf() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter((t) => !isRestrictedUrl(t.url));
  if (validTabs.length === 0) return;

  const originalActive = validTabs.find((t) => t.active) || validTabs[0];
  const pages = [];

  for (const t of validTabs) {
    try {
      await chrome.tabs.update(t.id, { active: true });
      await sleep(380);
      const dataUrl = await chrome.tabs.captureVisibleTab(t.windowId, { format: "png" });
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
      ishot_multi_pages: pages
    });

    await openEditorPage();
  }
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
