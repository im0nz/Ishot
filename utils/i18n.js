// iShot Bilingual Dictionary (English Default + Persian)
// Author: imonz | https://imonz.ir

const ISHOT_I18N = {
  en: {
    dir: "ltr",
    langLabel: "فا",
    langTooltip: "تغییر زبان به فارسی",
    tagline: "Smart Screenshot & PDF Studio",
    captureArea: "Select Area / Smart Element",
    captureAreaSub: "Drag box or click any page block • Alt+S",
    captureFull: "Full Scrolling Page",
    captureFullSub: "Auto-scroll & hide sticky headers • Alt+F",
    captureVisible: "Visible Area",
    captureVisibleSub: "Instant viewport snapshot • Alt+V",
    captureDelay: "Delayed Capture (3s)",
    captureDelaySub: "Capture dropdowns & hover menus",
    captureTabs: "All Open Tabs → PDF",
    captureTabsSub: "Combine all tabs into one document",
    openHistory: "Editor & Capture History",
    restrictedPage: "Chrome internal pages cannot be captured.",
    capturingFull: "Scrolling & capturing page...",
    capturingTabs: "Capturing open tabs...",
    // Selector overlay
    selHint: "Click an element to snap, or drag to select area • Enter: Copy • Esc: Cancel",
    btnCopy: "Copy",
    btnCopied: "Copied!",
    btnFrame: "Frame",
    btnEdit: "Edit",
    btnSave: "Save",
    btnCancel: "Cancel",
    delayCountdown: "Capturing in",
    // Editor
    editorTitle: "iShot Studio",
    toolRect: "Rectangle",
    toolArrow: "Arrow",
    toolPen: "Pen",
    toolBlur: "Blur / Redact",
    toolStep: "Step Badge",
    toolText: "Text",
    undo: "Undo",
    redo: "Redo",
    clearEdits: "Reset",
    frameToggle: "Browser Frame",
    copyClipboard: "Copy Image",
    copiedClipboard: "Copied to Clipboard!",
    downloadPng: "PNG",
    downloadJpg: "JPG",
    downloadWebp: "WebP",
    exportPdfSingle: "PDF (Fit)",
    exportPdfMulti: "PDF (A4 Pages)",
    printImg: "Print",
    historyTitle: "Local History (100% Private)",
    historyEmpty: "No saved captures yet.",
    clearHistory: "Clear All",
    deleteItem: "Delete",
    enterTextPrompt: "Enter annotation text:",
    privacyNote: "100% Offline & Private • Stored locally in your browser",
    madeBy: "Crafted by"
  },
  fa: {
    dir: "rtl",
    langLabel: "EN",
    langTooltip: "Switch language to English",
    tagline: "استودیو هوشمند اسکرین‌شات و PDF",
    captureArea: "انتخاب بخش / المان هوشمند",
    captureAreaSub: "کادر بکشید یا روی بلوک کلیک کنید • Alt+S",
    captureFull: "اسکرین‌شات تمام‌صفحه",
    captureFullSub: "اسکرول خودکار و حذف هدر شناور • Alt+F",
    captureVisible: "بخش قابل مشاهده",
    captureVisibleSub: "عکسبرداری فوری از نمای فعلی • Alt+V",
    captureDelay: "شات با تأخیر ۳ ثانیه",
    captureDelaySub: "مناسب منوهای بازشو و تولتیپ‌ها",
    captureTabs: "تمام تب‌های باز ← PDF",
    captureTabsSub: "تجمیع همه تب‌ها در یک فایل",
    openHistory: "ویرایشگر و تاریخچه آفلاین",
    restrictedPage: "امکان عکسبرداری از صفحات داخلی کروم وجود ندارد.",
    capturingFull: "در حال اسکرول و عکسبرداری...",
    capturingTabs: "در حال عکسبرداری از تب‌ها...",
    // Selector overlay
    selHint: "روی یک المان کلیک کنید یا با موس کادر بکشید • Enter: کپی • Esc: لغو",
    btnCopy: "کپی",
    btnCopied: "کپی شد!",
    btnFrame: "قاب",
    btnEdit: "ویرایش",
    btnSave: "ذخیره",
    btnCancel: "لغو",
    delayCountdown: "عکسبرداری تا",
    // Editor
    editorTitle: "استودیو iShot",
    toolRect: "کادر",
    toolArrow: "فلش",
    toolPen: "قلم",
    toolBlur: "تار کردن (سانسور)",
    toolStep: "شماره‌گذاری",
    toolText: "متن",
    undo: "بازگشت",
    redo: "تکرار",
    clearEdits: "بازنشانی",
    frameToggle: "قاب مرورگر",
    copyClipboard: "کپی در کلیپ‌بورد",
    copiedClipboard: "در کلیپ‌بورد کپی شد!",
    downloadPng: "PNG",
    downloadJpg: "JPG",
    downloadWebp: "WebP",
    exportPdfSingle: "PDF (تک‌صفحه)",
    exportPdfMulti: "PDF (چندصفحه A4)",
    printImg: "چاپ",
    historyTitle: "تاریخچه آفلاین (۱۰۰٪ خصوصی)",
    historyEmpty: "هنوز اسکرین‌شاتی ذخیره نشده است.",
    clearHistory: "پاک کردن همه",
    deleteItem: "حذف",
    enterTextPrompt: "متن مورد نظر را وارد کنید:",
    privacyNote: "۱۰۰٪ آفلاین و خصوصی • ذخیره‌سازی فقط روی مرورگر شما",
    madeBy: "ساخته شده توسط"
  }
};

async function getAppLang() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["ishot_lang"], (res) => {
      resolve(res.ishot_lang === "fa" ? "fa" : "en");
    });
  });
}

async function setAppLang(lang) {
  const clean = lang === "fa" ? "fa" : "en";
  return new Promise((resolve) => {
    chrome.storage.local.set({ ishot_lang: clean }, () => resolve(clean));
  });
}
