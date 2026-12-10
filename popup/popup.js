// iShot Popup Controller — by iMonZ
let currentLang = "en";
let liveShortcuts = {};

async function loadLiveShortcuts() {
  try {
    if (chrome.commands && chrome.commands.getAll) {
      const cmds = await chrome.commands.getAll();
      liveShortcuts = {};
      for (const c of cmds) {
        if (c && c.name) liveShortcuts[c.name] = c.shortcut || "";
      }
    }
  } catch (e) {}
}

function getShortcutsUrl() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/Firefox\//.test(ua)) return "about:addons";
  if (/Edg\//.test(ua)) return "edge://extensions/shortcuts";
  if (/Brave/.test(ua)) return "brave://extensions/shortcuts";
  if (/OPR\//.test(ua)) return "opera://extensions/shortcuts";
  return "chrome://extensions/shortcuts";
}

document.addEventListener("DOMContentLoaded", async () => {
  currentLang = await getSavedLanguage();
  await loadLiveShortcuts();
  applyLanguage(currentLang);

  document.getElementById("lang-toggle").addEventListener("click", async () => {
    currentLang = currentLang === "en" ? "fa" : "en";
    await setSavedLanguage(currentLang);
    applyLanguage(currentLang);
  });

  document.getElementById("btn-fix-shortcuts").addEventListener("click", async () => {
    const targetUrl = getShortcutsUrl();
    try {
      await chrome.tabs.create({ url: targetUrl });
      window.close();
    } catch (e) {}
  });

  // Guide Modal Controls
  const guideModal = document.getElementById("guide-modal");
  document.getElementById("guide-btn").addEventListener("click", () => {
    guideModal.hidden = false;
  });
  document.getElementById("guide-close-x").addEventListener("click", () => {
    guideModal.hidden = true;
  });
  document.getElementById("guide-done-btn").addEventListener("click", () => {
    guideModal.hidden = true;
  });
  guideModal.addEventListener("click", (e) => {
    if (e.target === guideModal) guideModal.hidden = true;
  });

  document.getElementById("btn-area").addEventListener("click", async () => {
    const resp = await chrome.runtime.sendMessage({ action: "start-area" });
    if (resp && resp.ok) {
      window.close();
    } else {
      showStatus(ISHOT_I18N[currentLang].restrictedPage);
    }
  });

  document.getElementById("btn-visible").addEventListener("click", async () => {
    const resp = await chrome.runtime.sendMessage({ action: "capture-visible" });
    if (resp && resp.ok) {
      window.close();
    } else {
      showStatus(ISHOT_I18N[currentLang].restrictedPage);
    }
  });

  document.getElementById("btn-full").addEventListener("click", async () => {
    const t = ISHOT_I18N[currentLang];
    showStatus(t.capturingFull);
    const resp = await chrome.runtime.sendMessage({ action: "capture-full" });
    if (resp && resp.ok) {
      window.close();
    } else {
      showStatus(t.restrictedPage);
    }
  });

  document.getElementById("btn-delay").addEventListener("click", async () => {
    const t = ISHOT_I18N[currentLang];
    let sec = 3;
    showStatus(`${t.countdownText} ${sec}${t.seconds}...`);
    const timer = setInterval(async () => {
      sec -= 1;
      if (sec > 0) {
        showStatus(`${t.countdownText} ${sec}${t.seconds}...`);
      } else {
        clearInterval(timer);
        const resp = await chrome.runtime.sendMessage({ action: "capture-visible" });
        if (resp && resp.ok) {
          window.close();
        } else {
          showStatus(t.restrictedPage);
        }
      }
    }, 1000);
  });

  document.getElementById("btn-tabs-pdf").addEventListener("click", async () => {
    const t = ISHOT_I18N[currentLang];
    let granted = false;
    try {
      granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
    } catch (e) {}
    if (!granted) {
      showStatus(t.tabsPermNeeded);
      return;
    }
    showStatus(t.capturingTabs);
    const resp = await chrome.runtime.sendMessage({ action: "capture-all-tabs-pdf" });
    if (resp && resp.ok) {
      window.close();
    } else {
      showStatus(t.tabsPermNeeded);
    }
  });

  document.getElementById("btn-editor").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ action: "open-editor" });
    window.close();
  });
});

function formatDescWithLiveShortcut(baseDesc, cmdName) {
  const baseOnly = baseDesc.split("•")[0].trim();
  if (Object.prototype.hasOwnProperty.call(liveShortcuts, cmdName)) {
    const sc = liveShortcuts[cmdName];
    return sc ? `${baseOnly} • ${sc}` : baseOnly;
  }
  return baseDesc;
}

function applyLanguage(lang) {
  const t = ISHOT_I18N[lang] || ISHOT_I18N.en;
  document.documentElement.lang = lang;
  document.documentElement.dir = t.dir;

  document.getElementById("version-badge").textContent = t.versionBadge;
  document.getElementById("lang-toggle").textContent = t.langBtn;
  document.getElementById("lang-toggle").title = t.langBtnTitle;
  document.getElementById("guide-btn-label").textContent = t.guideBtn;
  document.getElementById("guide-btn").title = t.guideBtnTitle;

  document.getElementById("subtitle").textContent = t.subtitle;
  document.getElementById("area-title").textContent = t.areaTitle;
  document.getElementById("area-desc").textContent = formatDescWithLiveShortcut(t.areaDesc, "capture-area");
  document.getElementById("full-title").textContent = t.fullTitle;
  document.getElementById("full-desc").textContent = formatDescWithLiveShortcut(t.fullDesc, "capture-full");
  document.getElementById("visible-title").textContent = t.visibleTitle;
  document.getElementById("visible-desc").textContent = formatDescWithLiveShortcut(t.visibleDesc, "capture-visible");
  document.getElementById("delay-title").textContent = t.delayTitle;
  document.getElementById("delay-desc").textContent = t.delayDesc;
  document.getElementById("tabs-title").textContent = t.tabsPdfTitle;
  document.getElementById("tabs-desc").textContent = t.tabsPdfDesc;
  document.getElementById("editor-btn-text").textContent = t.editorBtn;

  document.getElementById("made-by-prefix").textContent = t.madeByPrefix;
  document.getElementById("brand-link").textContent = t.brandName;

  // Show warning banner if any core shortcut was left unassigned by the browser
  const alertBox = document.getElementById("shortcut-alert");
  const hasMissingShortcut =
    Object.keys(liveShortcuts).length > 0 &&
    (!liveShortcuts["capture-area"] || !liveShortcuts["capture-full"]);
  if (hasMissingShortcut) {
    document.getElementById("shortcut-alert-text").textContent = t.shortcutUnsetHint;
    document.getElementById("btn-fix-shortcuts").textContent = t.shortcutFixBtn;
    alertBox.hidden = false;
  } else {
    alertBox.hidden = true;
  }

  // Populate Guide Modal with live shortcuts
  document.getElementById("guide-title").textContent = t.guideTitle;
  document.getElementById("guide-subtitle").textContent = t.guideSubtitle;
  document.getElementById("guide-privacy-title").textContent = t.guidePrivacyTitle;
  document.getElementById("guide-privacy-desc").textContent = t.guidePrivacyDesc;
  document.getElementById("guide-done-btn").textContent = t.guideClose;

  const scArea = liveShortcuts["capture-area"] ? ` (${liveShortcuts["capture-area"]})` : "";
  const scFull = liveShortcuts["capture-full"] ? ` (${liveShortcuts["capture-full"]})` : "";

  const listEl = document.getElementById("guide-items-container");
  const guideNodes = t.guideItems.map((item, idx) => {
    const div = document.createElement("div");
    div.className = "guide-item";
    const h3 = document.createElement("h3");
    let title = item.title;
    if (idx === 0 && scArea) title += scArea;
    if (idx === 2 && scFull) title += scFull;
    h3.textContent = title;
    const p = document.createElement("p");
    p.textContent = item.desc;
    div.append(h3, p);
    return div;
  });
  listEl.replaceChildren(...guideNodes);
}

function showStatus(text) {
  const banner = document.getElementById("status-banner");
  const label = document.getElementById("status-text");
  label.textContent = text;
  banner.hidden = false;
}
