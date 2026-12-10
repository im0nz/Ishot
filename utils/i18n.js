// iShot Bilingual Dictionary (English & Persian) — by iMonZ
var ISHOT_I18N = {
  en: {
    dir: "ltr",
    langBtn: "فا",
    langBtnTitle: "تغییر زبان به فارسی",
    versionBadge: "v1.3.1",
    subtitle: "Smart Screenshot & PDF Capture",
    guideBtn: "Guide",
    guideBtnTitle: "Features & Shortcuts Guide",
    areaTitle: "Select Area / Smart Element",
    areaDesc: "Drag to crop or click any page block • Alt+S",
    fullTitle: "Full Scrolling Page",
    fullDesc: "Auto-scroll stitch & hide sticky headers • Alt+Shift+F",
    visibleTitle: "Visible Area",
    visibleDesc: "Instant capture of current viewport • Alt+V",
    delayTitle: "3s Delayed Shot",
    delayDesc: "Great for dropdowns & tooltips",
    tabsPdfTitle: "All Open Tabs → PDF",
    tabsPdfDesc: "Merge open tabs into one PDF",
    editorBtn: "Open Editor & Offline History",
    madeByPrefix: "Made by",
    brandName: "iMonZ",
    capturingFull: "Scrolling & stitching full page...",
    capturingTabs: "Capturing open tabs...",
    countdownText: "Capturing in",
    seconds: "s",
    restrictedPage: "Browser system pages cannot be captured. Open a regular website tab.",
    tabsPermNeeded: "Capturing all tabs needs permission to view them. Please allow access when asked.",
    shortcutUnsetHint: "One or more keyboard shortcuts are unassigned in your browser.",
    shortcutFixBtn: "Fix Shortcuts",
    welcomeCanvasText: "iShot — Capture any page using your shortcut or toolbar icon",

    // Context Menu
    ctxParent: "iShot — Smart Screenshot",
    ctxArea: "Select Area / Smart Element",
    ctxFull: "Capture Full Scrolling Page",
    ctxVisible: "Capture Visible Area",
    ctxDelay: "Delayed Capture (3 Seconds)",
    ctxTabsPdf: "Merge All Open Tabs → PDF",
    ctxEditor: "Open Editor & History",

    // Selector Overlay
    selHint: "Click any highlighted block or drag to select • Esc to cancel",
    selCopy: "Copy",
    selCopied: "Copied!",
    selFrame: "Frame",
    selEdit: "Edit",
    selSave: "Save PNG",
    selCancel: "Cancel",

    // Editor
    editorAppTitle: "iShot Editor",
    toolRect: "Rectangle",
    toolArrow: "Arrow",
    toolPen: "Freehand",
    toolBlur: "Blur / Redact",
    toolStep: "Step Badge",
    toolText: "Text",
    colorLabel: "Color",
    sizeLabel: "Size",
    undo: "Undo",
    redo: "Redo",
    clear: "Reset",
    frameToggle: "Browser Frame",
    copyImg: "Copy",
    copiedToast: "Copied to clipboard in full quality!",
    clipboardFallbackToast: "Direct clipboard blocked on this page — opened in Editor.",
    exportPng: "PNG",
    exportJpg: "JPG",
    exportWebp: "WebP",
    exportPdfFit: "PDF (Fit)",
    exportPdfA4: "PDF (A4)",
    printBtn: "Print",
    historyTitle: "Recent Captures",
    clearHistory: "Clear All",
    emptyHistory: "No captures saved yet.",
    multiTabBadge: "Multi-Tab PDF",
    tabsCountSuffix: "tabs ready",
    readyStatus: "Full Quality Ready",
    deleteItem: "Delete",
    enterTextPlaceholder: "Type note & press Enter...",
    defaultTextSample: "Note",

    // Built-in Guide Modal
    guideTitle: "iShot Quick Guide",
    guideSubtitle: "Everything you can do without leaving your browser",
    guideItems: [
      {
        title: "Smart Element Snap & Crop",
        desc: "Hover over any card, button, or section on a webpage to snap to it automatically, or drag freely with a 4× pixel magnifier."
      },
      {
        title: "Instant Copy & Live Browser Frame",
        desc: "Press Enter or click Copy in the floating bar to paste straight into Telegram, WhatsApp, or Docs. Toggle Browser Frame anytime to wrap shots in a clean window."
      },
      {
        title: "Full Scrolling Page",
        desc: "Automatically scrolls long articles or storefronts, hides sticky top headers so they never repeat, and stitches everything seamlessly."
      },
      {
        title: "3-Second Delay & Right-Click Menu",
        desc: "Use Delayed Shot to capture hover menus and dropdowns, or right-click anywhere on a page to access all iShot tools directly."
      },
      {
        title: "All Open Tabs → PDF & Studio Editor",
        desc: "Combine all open browser tabs into a single multi-page PDF, or annotate with arrows, numbered steps, blur redaction, and crisp exports."
      }
    ],
    guidePrivacyTitle: "100% Offline & Private",
    guidePrivacyDesc: "All screenshots and history stay strictly inside your browser's local storage. Nothing is ever uploaded to any server.",
    guideClose: "Got It"
  },
  fa: {
    dir: "rtl",
    langBtn: "EN",
    langBtnTitle: "Switch to English",
    versionBadge: "نسخه ۱.۳.۱",
    subtitle: "اسکرین‌شات هوشمند و خروجی PDF",
    guideBtn: "راهنما",
    guideBtnTitle: "آموزش قابلیت‌ها و میانبرها",
    areaTitle: "انتخاب بخش / المان هوشمند",
    areaDesc: "کادر بکشید یا روی هر بخش کلیک کنید • Alt+S",
    fullTitle: "اسکرین‌شات تمام‌صفحه",
    fullDesc: "اسکرول خودکار و حذف هدرهای چسبان • Alt+Shift+F",
    visibleTitle: "بخش قابل مشاهده",
    visibleDesc: "عکسبرداری فوری از نمای فعلی صفحه • Alt+V",
    delayTitle: "شات با تأخیر ۳ ثانیه",
    delayDesc: "مناسب منوهای بازشو و تولتیپ‌ها",
    tabsPdfTitle: "تمام تب‌های باز ← PDF",
    tabsPdfDesc: "تجمیع تب‌های باز در یک فایل PDF",
    editorBtn: "ویرایشگر و تاریخچه آفلاین",
    madeByPrefix: "ساخته شده توسط",
    brandName: "iMonZ",
    capturingFull: "در حال اسکرول و ثبت تمام صفحه...",
    capturingTabs: "در حال ثبت تب‌های باز...",
    countdownText: "ثبت تصویر تا",
    seconds: "ثانیه",
    restrictedPage: "صفحات سیستمی مرورگر قابل ثبت نیستند. یک وب‌سایت معمولی باز کنید.",
    tabsPermNeeded: "برای ثبت همه تب‌ها باید اجازهٔ دسترسی به تب‌ها را بدهید. هنگام درخواست، گزینهٔ اجازه را بزنید.",
    shortcutUnsetHint: "یکی از کلیدهای میانبر در مرورگر شما غیرفعال یا بدون کلید است.",
    shortcutFixBtn: "تنظیم میانبرها",
    welcomeCanvasText: "iShot — با کلید میانبر یا آیکون نوار ابزار از هر صفحه‌ای اسکرین‌شات بگیرید",

    // Context Menu
    ctxParent: "iShot — اسکرین‌شات هوشمند",
    ctxArea: "انتخاب بخش / المان هوشمند",
    ctxFull: "اسکرین‌شات تمام‌صفحه",
    ctxVisible: "بخش قابل مشاهده",
    ctxDelay: "شات با تأخیر ۳ ثانیه",
    ctxTabsPdf: "تبدیل تمام تب‌های باز به PDF",
    ctxEditor: "باز کردن ویرایشگر و تاریخچه",

    // Selector Overlay
    selHint: "روی هر بخش کلیک کنید یا کادر بکشید • کلید Esc برای لغو",
    selCopy: "کپی",
    selCopied: "کپی شد!",
    selFrame: "قاب مرورگر",
    selEdit: "ویرایش",
    selSave: "ذخیره PNG",
    selCancel: "انصراف",

    // Editor
    editorAppTitle: "ویرایشگر iShot",
    toolRect: "کادر",
    toolArrow: "فلش",
    toolPen: "قلم آزاد",
    toolBlur: "محو / سانسور",
    toolStep: "شماره‌گذار",
    toolText: "متن",
    colorLabel: "رنگ",
    sizeLabel: "ضخامت",
    undo: "بازگشت",
    redo: "تکرار",
    clear: "پاک‌سازی",
    frameToggle: "قاب مرورگر",
    copyImg: "کپی تصویر",
    copiedToast: "تصویر با کیفیت اصلی در کلیپ‌بورد کپی شد!",
    clipboardFallbackToast: "کپی مستقیم در این صفحه محدود بود؛ تصویر در ویرایشگر باز شد.",
    exportPng: "PNG",
    exportJpg: "JPG",
    exportWebp: "WebP",
    exportPdfFit: "PDF هم‌اندازه",
    exportPdfA4: "PDF کاغذ A4",
    printBtn: "چاپ",
    historyTitle: "اسکرین‌شات‌های اخیر",
    clearHistory: "حذف همه",
    emptyHistory: "هنوز اسکرین‌شاتی ثبت نشده است.",
    multiTabBadge: "خروجی چند تب PDF",
    tabsCountSuffix: "تب آماده خروجی",
    readyStatus: "کیفیت اصلی آماده",
    deleteItem: "حذف",
    enterTextPlaceholder: "متن را بنویسید و Enter بزنید...",
    defaultTextSample: "یادداشت",

    // Built-in Guide Modal
    guideTitle: "راهنمای سریع iShot",
    guideSubtitle: "آشنایی با تمام قابلیت‌ها و میانبرهای افزونه",
    guideItems: [
      {
        title: "انتخاب هوشمند المان و کادر دلخواه",
        desc: "موس را روی کارت‌ها، دکمه‌ها یا بخش‌های صفحه ببرید تا خودکار تشخیص داده شوند، یا با ذره‌بین ۴ برابری دقیقاً محدوده دلخواه را ببرید."
      },
      {
        title: "کپی فوری و قاب مرورگر در لحظه",
        desc: "با زدن Enter یا دکمه کپی، تصویر با کیفیت اصلی در کلیپ‌بورد قرار می‌گیرد و مستقیم در تلگرام یا واتساپ پیست می‌شود. با دکمه قاب مرورگر هم در لحظه قاب مدرن اضافه کنید."
      },
      {
        title: "اسکرین‌شات تمام‌صفحه هوشمند",
        desc: "صفحات طولانی را به‌صورت خودکار اسکرول می‌کند، منوها و هدرهای چسبان بالا را مخفی می‌کند تا تکرار نشوند و یک تصویر یکپارچه می‌سازد."
      },
      {
        title: "شات با تأخیر ۳ ثانیه و منوی کلیک راست",
        desc: "برای عکسبرداری از منوهای بازشو از شات با تأخیر استفاده کنید، یا در هر صفحه‌ای راست‌کلیک کنید تا به تمام ابزارهای iShot دسترسی داشته باشید."
      },
      {
        title: "تبدیل تب‌های باز به PDF و ویرایشگر حرفه‌ای",
        desc: "تمام تب‌های باز را در یک فایل PDF چندصفحه‌ای ادغام کنید یا در ویرایشگر با فلش، شماره‌گذار، ابزار محو کردن اطلاعات حساس و خروجی بدون افت کیفیت کار کنید."
      }
    ],
    guidePrivacyTitle: "۱۰۰٪ آفلاین و کاملاً خصوصی",
    guidePrivacyDesc: "تمام تصاویر و تاریخچه فقط در حافظه داخلی مرورگر شما ذخیره می‌شوند و هیچ داده‌ای به هیچ سروری ارسال نمی‌شود.",
    guideClose: "متوجه شدم"
  }
};

async function getSavedLanguage() {
  try {
    const res = await chrome.storage.local.get("ishot_lang");
    if (res && res.ishot_lang && ISHOT_I18N[res.ishot_lang]) {
      return res.ishot_lang;
    }
  } catch (e) {}
  const ui = (chrome.i18n && chrome.i18n.getUILanguage) ? chrome.i18n.getUILanguage() : "en";
  return ui.startsWith("fa") ? "fa" : "en";
}

async function setSavedLanguage(lang) {
  if (!ISHOT_I18N[lang]) return;
  await chrome.storage.local.set({ ishot_lang: lang });
}

// Adapt default fallback shortcut labels for Firefox vs Chromium before live chrome.commands.getAll() resolves
(function adaptShortcutLabels() {
  try {
    if (typeof navigator === "undefined" || !/Firefox\//.test(navigator.userAgent)) return;
    ISHOT_I18N.en.areaDesc = "Drag to crop or click any page block • Ctrl+Alt+S";
    ISHOT_I18N.en.fullDesc = "Auto-scroll stitch & hide sticky headers • Ctrl+Alt+F";
    ISHOT_I18N.en.visibleDesc = "Instant capture of current viewport • Ctrl+Alt+V";
    ISHOT_I18N.fa.areaDesc = "کادر بکشید یا روی هر بخش کلیک کنید • Ctrl+Alt+S";
    ISHOT_I18N.fa.fullDesc = "اسکرول خودکار و حذف هدرهای چسبان • Ctrl+Alt+F";
    ISHOT_I18N.fa.visibleDesc = "عکسبرداری فوری از نمای فعلی صفحه • Ctrl+Alt+V";
  } catch (e) {}
})();
