// iShot Background Service Worker (Manifest V3)
// Author: imonz | https://imonz.ir

const RESTRICTED_PREFIXES = ["chrome://", "chrome-extension://", "edge://", "about:", "view-source:"];

function isCapturableUrl(url) {
  if (!url) return false;
  return !RESTRICTED_PREFIXES.some((p) => url.startsWith(p));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Keyboard Shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isCapturableUrl(tab.url)) return;

  if (command === "capture-area") {
    await startAreaSelection(tab);
  } else if (command === "capture-full") {
    await startFullPageCapture(tab);
  } else if (command === "capture-visible") {
    await startVisibleCapture(tab);
  }
});

// Messages from Popup / Content / Editor
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.action === "start-area") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !isCapturableUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await startAreaSelection(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "start-full") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !isCapturableUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await startFullPageCapture(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "start-visible") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !isCapturableUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await startVisibleCapture(tab);
        sendResponse({ ok: true });
      } else if (msg.action === "start-delay") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !isCapturableUrl(tab.url)) {
          sendResponse({ ok: false, error: "restricted" });
          return;
        }
        await startDelayedSelection(tab, msg.seconds || 3);
        sendResponse({ ok: true });
      } else if (msg.action === "start-all-tabs") {
        await captureAllOpenTabs();
        sendResponse({ ok: true });
      } else if (msg.action === "open-editor-with-data") {
        await chrome.storage.local.set({
          ishot_pending: {
            mode: "single",
            dataUrl: msg.dataUrl,
            title: msg.title || "iShot Capture",
            url: msg.url || "",
            timestamp: Date.now()
          }
        });
        await chrome.tabs.create({ url: chrome.runtime.getURL("editor/editor.html?mode=single") });
        sendResponse({ ok: true });
      } else if (msg.action === "download-data-url") {
        await chrome.downloads.download({
          url: msg.dataUrl,
          filename: msg.filename || `iShot_${Date.now()}.png`,
          saveAs: false
        });
        sendResponse({ ok: true });
      }
    } catch (err) {
      console.error("iShot error:", err);
      sendResponse({ ok: false, error: String(err) });
    }
  })();
  return true;
});

async function startAreaSelection(tab) {
  const screenshotUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  const langRes = await chrome.storage.local.get(["ishot_lang"]);
  const lang = langRes.ishot_lang === "fa" ? "fa" : "en";

  await chrome.scripting.insertCSS({
    target: { tabId: tab.id },
    files: ["content/selector.css"]
  });

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content/selector.js"]
  });

  await chrome.tabs.sendMessage(tab.id, {
    action: "init-selector",
    screenshotUrl,
    pageTitle: tab.title || "Web Page",
    pageUrl: tab.url || "",
    lang
  });
}

async function startDelayedSelection(tab, seconds = 3) {
  const langRes = await chrome.storage.local.get(["ishot_lang"]);
  const lang = langRes.ishot_lang === "fa" ? "fa" : "en";
  const label = lang === "fa" ? "عکسبرداری تا" : "Capturing in";

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (secs, textLabel) => {
      return new Promise((resolve) => {
        const existing = document.getElementById("ishot-delay-badge");
        if (existing) existing.remove();

        const badge = document.createElement("div");
        badge.id = "ishot-delay-badge";
        Object.assign(badge.style, {
          position: "fixed",
          bottom: "24px",
          right: "24px",
          zIndex: "2147483647",
          background: "rgba(15, 23, 42, 0.94)",
          color: "#f8fafc",
          border: "1px solid rgba(56, 189, 248, 0.5)",
          borderRadius: "14px",
          padding: "12px 18px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "14px",
          fontWeight: "600",
          boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
          display: "flex",
          alignItems: "center",
          gap: "10px"
        });

        let left = secs;
        badge.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#38bdf8;display:inline-block;"></span><span>${textLabel} <strong style="color:#38bdf8;font-size:17px;">${left}s</strong></span>`;
        document.documentElement.appendChild(badge);

        const timer = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            clearInterval(timer);
            badge.remove();
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          } else {
            badge.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#38bdf8;display:inline-block;"></span><span>${textLabel} <strong style="color:#38bdf8;font-size:17px;">${left}s</strong></span>`;
          }
        }, 1000);
      });
    },
    args: [seconds, label]
  });

  await startAreaSelection(tab);
}

async function startVisibleCapture(tab) {
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await chrome.storage.local.set({
    ishot_pending: {
      mode: "single",
      dataUrl,
      title: tab.title || "Visible Capture",
      url: tab.url || "",
      timestamp: Date.now()
    }
  });
  await chrome.tabs.create({ url: chrome.runtime.getURL("editor/editor.html?mode=single") });
}

async function startFullPageCapture(tab) {
  // Prepare page: measure dimensions, save scroll, detect sticky/fixed elements
  const [{ result: meta }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      window.__ishotOrigScroll = { x: window.scrollX, y: window.scrollY };
      window.__ishotOrigOverflow = document.documentElement.style.overflow;
      document.documentElement.style.scrollBehavior = "auto";

      // Identify fixed/sticky elements
      const fixedEls = [];
      const all = document.querySelectorAll("*");
      for (const el of all) {
        const st = getComputedStyle(el);
        if ((st.position === "fixed" || st.position === "sticky") && st.display !== "none" && st.visibility !== "hidden") {
          fixedEls.push(el);
        }
      }
      window.__ishotFixedEls = fixedEls;

      const body = document.body;
      const html = document.documentElement;
      const totalWidth = Math.max(html.clientWidth, html.scrollWidth, body ? body.scrollWidth : 0);
      const totalHeight = Math.min(
        25000, // safe canvas height cap
        Math.max(html.clientHeight, html.scrollHeight, body ? body.scrollHeight : 0)
      );

      return {
        totalWidth,
        totalHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        dpr: window.devicePixelRatio || 1
      };
    }
  });

  const slices = [];
  const stepY = meta.viewportHeight;
  let currentY = 0;
  let index = 0;

  while (currentY < meta.totalHeight) {
    // Scroll & hide sticky headers after the first slice
    const [{ result: actualY }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (targetY, hideFixed) => {
        if (window.__ishotFixedEls) {
          for (const el of window.__ishotFixedEls) {
            if (hideFixed) {
              if (!el.dataset.ishotPrevVis) {
                el.dataset.ishotPrevVis = el.style.visibility || "__empty__";
              }
              el.style.setProperty("visibility", "hidden", "important");
            }
          }
        }
        window.scrollTo(0, targetY);
        return window.scrollY;
      },
      args: [currentY, index > 0]
    });

    // Respect Chrome captureVisibleTab rate limit (~2 calls/sec max) + lazy-load settle
    await sleep(550);

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    slices.push({
      y: actualY,
      dataUrl
    });

    if (actualY + stepY >= meta.totalHeight) break;
    currentY += stepY;
    index++;
    if (index > 35) break; // safety guard
  }

  // Restore scroll and fixed elements
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      if (window.__ishotFixedEls) {
        for (const el of window.__ishotFixedEls) {
          const prev = el.dataset.ishotPrevVis;
          if (prev === "__empty__") {
            el.style.removeProperty("visibility");
          } else if (prev) {
            el.style.visibility = prev;
          }
          delete el.dataset.ishotPrevVis;
        }
        delete window.__ishotFixedEls;
      }
      if (window.__ishotOrigScroll) {
        window.scrollTo(window.__ishotOrigScroll.x, window.__ishotOrigScroll.y);
        delete window.__ishotOrigScroll;
      }
    }
  });

  await chrome.storage.local.set({
    ishot_pending: {
      mode: "stitch",
      meta,
      slices,
      title: tab.title || "Full Page Capture",
      url: tab.url || "",
      timestamp: Date.now()
    }
  });

  await chrome.tabs.create({ url: chrome.runtime.getURL("editor/editor.html?mode=stitch") });
}

async function captureAllOpenTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter((t) => isCapturableUrl(t.url));
  const [originalTab] = await chrome.tabs.query({ active: true, currentWindow: true });

  const items = [];
  for (const t of validTabs) {
    await chrome.tabs.update(t.id, { active: true });
    await sleep(550);
    const dataUrl = await chrome.tabs.captureVisibleTab(t.windowId, { format: "png" });
    items.push({
      dataUrl,
      title: t.title || "Tab",
      url: t.url || ""
    });
  }

  if (originalTab) {
    await chrome.tabs.update(originalTab.id, { active: true });
  }

  await chrome.storage.local.set({
    ishot_pending: {
      mode: "batch",
      items,
      title: `All Tabs (${items.length})`,
      url: "",
      timestamp: Date.now()
    }
  });

  await chrome.tabs.create({ url: chrome.runtime.getURL("editor/editor.html?mode=batch") });
}
