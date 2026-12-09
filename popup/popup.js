// iShot Popup Controller
// Author: imonz | https://imonz.ir

let currentLang = "en";

function applyLanguage(lang) {
  currentLang = lang;
  const dict = ISHOT_I18N[lang] || ISHOT_I18N.en;
  document.documentElement.lang = lang;
  document.documentElement.dir = dict.dir;

  document.getElementById("tagline").textContent = dict.tagline;
  const langBtn = document.getElementById("langToggle");
  langBtn.textContent = dict.langLabel;
  langBtn.title = dict.langTooltip;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
}

function showStatus(text, isError = false) {
  const el = document.getElementById("statusBanner");
  el.textContent = text;
  el.className = isError ? "status error" : "status";
}

document.addEventListener("DOMContentLoaded", async () => {
  const savedLang = await getAppLang();
  applyLanguage(savedLang);

  document.getElementById("langToggle").addEventListener("click", async () => {
    const next = currentLang === "en" ? "fa" : "en";
    await setAppLang(next);
    applyLanguage(next);
  });

  document.getElementById("btnArea").addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "start-area" }, (res) => {
      if (res && !res.ok) {
        showStatus(ISHOT_I18N[currentLang].restrictedPage, true);
      } else {
        window.close();
      }
    });
  });

  document.getElementById("btnFull").addEventListener("click", () => {
    showStatus(ISHOT_I18N[currentLang].capturingFull, false);
    chrome.runtime.sendMessage({ action: "start-full" }, (res) => {
      if (res && !res.ok) {
        showStatus(ISHOT_I18N[currentLang].restrictedPage, true);
      } else {
        window.close();
      }
    });
  });

  document.getElementById("btnVisible").addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "start-visible" }, (res) => {
      if (res && !res.ok) {
        showStatus(ISHOT_I18N[currentLang].restrictedPage, true);
      } else {
        window.close();
      }
    });
  });

  document.getElementById("btnDelay").addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "start-delay", seconds: 3 }, (res) => {
      if (res && !res.ok) {
        showStatus(ISHOT_I18N[currentLang].restrictedPage, true);
      } else {
        window.close();
      }
    });
  });

  document.getElementById("btnTabs").addEventListener("click", () => {
    showStatus(ISHOT_I18N[currentLang].capturingTabs, false);
    chrome.runtime.sendMessage({ action: "start-all-tabs" }, () => {
      window.close();
    });
  });

  document.getElementById("btnHistory").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("editor/editor.html?mode=history") });
    window.close();
  });
});
