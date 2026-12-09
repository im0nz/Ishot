// iShot Popup Controller — by iMonZ
let currentLang = "en";

document.addEventListener("DOMContentLoaded", async () => {
  currentLang = await getSavedLanguage();
  applyLanguage(currentLang);

  document.getElementById("lang-toggle").addEventListener("click", async () => {
    currentLang = currentLang === "en" ? "fa" : "en";
    await setSavedLanguage(currentLang);
    applyLanguage(currentLang);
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
    showStatus(t.capturingTabs);
    const resp = await chrome.runtime.sendMessage({ action: "capture-all-tabs-pdf" });
    if (resp && resp.ok) {
      window.close();
    }
  });

  document.getElementById("btn-editor").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ action: "open-editor" });
    window.close();
  });
});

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
  document.getElementById("area-desc").textContent = t.areaDesc;
  document.getElementById("full-title").textContent = t.fullTitle;
  document.getElementById("full-desc").textContent = t.fullDesc;
  document.getElementById("visible-title").textContent = t.visibleTitle;
  document.getElementById("visible-desc").textContent = t.visibleDesc;
  document.getElementById("delay-title").textContent = t.delayTitle;
  document.getElementById("delay-desc").textContent = t.delayDesc;
  document.getElementById("tabs-title").textContent = t.tabsPdfTitle;
  document.getElementById("tabs-desc").textContent = t.tabsPdfDesc;
  document.getElementById("editor-btn-text").textContent = t.editorBtn;

  document.getElementById("made-by-prefix").textContent = t.madeByPrefix;
  document.getElementById("brand-link").textContent = t.brandName;

  // Populate Guide Modal
  document.getElementById("guide-title").textContent = t.guideTitle;
  document.getElementById("guide-subtitle").textContent = t.guideSubtitle;
  document.getElementById("guide-privacy-title").textContent = t.guidePrivacyTitle;
  document.getElementById("guide-privacy-desc").textContent = t.guidePrivacyDesc;
  document.getElementById("guide-done-btn").textContent = t.guideClose;

  const listEl = document.getElementById("guide-items-container");
  listEl.innerHTML = "";
  t.guideItems.forEach((item) => {
    const div = document.createElement("div");
    div.className = "guide-item";
    div.innerHTML = `<h3>${item.title}</h3><p>${item.desc}</p>`;
    listEl.appendChild(div);
  });
}

function showStatus(text) {
  const banner = document.getElementById("status-banner");
  const label = document.getElementById("status-text");
  label.textContent = text;
  banner.hidden = false;
}
