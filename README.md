<div align="center">

**🌐 Language / زبان:** **English** | **[🇮🇷 راهنمای کامل فارسی (Persian Guide)](README.fa.md)**

[![Version](https://img.shields.io/badge/Version-1.3.1-2563EB?style=for-the-badge)](https://github.com/im0nz/iShot/releases)
[![Browsers](https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Firefox%20%7C%20Brave%20%7C%20Opera-10B981?style=for-the-badge)](https://github.com/im0nz/iShot/releases)
[![Privacy](https://img.shields.io/badge/100%25%20Offline%20%26%20Private-0F172A?style=for-the-badge)](https://imonz.ir)

</div>

> 🇮🇷 **کاربران فارسی‌زبان:** افزونه **iShot** به‌صورت کامل از **زبان فارسی و راست‌به‌چپ (RTL)** پشتیبانی می‌کند. برای مشاهده **آموزش نصب و استفاده ساده و گام‌به‌گام به زبان فارسی**، **[اینجا کلیک کنید (README.fa.md)](README.fa.md)**.

---

# iShot — Smart Screenshot & PDF Capture Extension (v1.3.1)

**iShot** is a fast, lightweight, 100% offline browser extension for **Chrome, Microsoft Edge, Firefox, Brave, and Opera**, built by **[iMonZ](https://imonz.ir)** for capturing clean screenshots, annotating visuals, and exporting crisp multi-page PDFs without third-party servers or tracking.

## Key Features
- **Smart Element Snap & Crop (`Alt+S` in Chrome/Edge • `Ctrl+Alt+S` in Firefox):** Automatically detects cards, containers, and buttons on hover, or lets you drag freely with a 4× pixel magnifier.
- **Instant Clipboard Copy & Live Browser Frame:** Press `Enter` or click **Copy** to paste straight into Telegram, WhatsApp, or documents, or wrap captures in a clean macOS/Chrome window frame in one click.
- **Full Scrolling Page (`Alt+Shift+F` in Chrome/Edge • `Ctrl+Alt+F` in Firefox):** Smoothly scrolls long pages, suppresses sticky/fixed top headers so they never repeat, and stitches everything seamlessly at native resolution.
- **Visible Viewport Capture (`Alt+V` in Chrome/Edge • `Ctrl+Alt+V` in Firefox):** Instant one-click capture of the visible screen area.
- **Right-Click Context Menu:** Access every iShot capture mode and the editor directly from the browser's right-click menu.
- **All Open Tabs → PDF:** Merge all open browser tabs into a single multi-page PDF (`Fit` or `A4`).
- **High-Readability Studio Editor:** Annotate with rectangles, arrows, freehand pen, numbered step badges, RTL/LTR inline text notes, and pixel blur redaction, then export as lossless `PNG`, `JPG (98%)`, `WebP (98%)`, or `PDF`.
- **Full Bilingual Support (English & Persian):** Instant one-click switch between English (`LTR`) and Persian (`RTL`), plus a built-in interactive **Guide** inside the extension.

---

## Installation (Step-by-Step)

### Option A: Chrome, Microsoft Edge, Brave & Opera
1. Download `iShot-chromium-edge-chrome-v1.3.1.zip` from [Releases](https://github.com/im0nz/iShot/releases).
2. Right-click the ZIP file and select **Extract All**.
   > **Important Note:** Keep the extracted folder in a permanent location (e.g., `Documents` or drive `D:`) and **do not delete or move it after installation**, as your browser loads the extension directly from this folder.
3. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge, `brave://extensions` in Brave, `opera://extensions` in Opera).
4. Toggle **Developer mode** ON in the top-right corner.
5. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
6. *(Optional)* Open `chrome://extensions/shortcuts` (or `edge://extensions/shortcuts`) to view or customize your keyboard shortcuts anytime.

### Option B: Mozilla Firefox (140.0+)
1. Download and extract `iShot-firefox-v1.3.1.zip` from [Releases](https://github.com/im0nz/iShot/releases).
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on...** and select the `manifest.json` file inside the extracted folder.
4. Default Firefox shortcuts are `Ctrl+Alt+S` (Area), `Ctrl+Alt+F` (Full Page), and `Ctrl+Alt+V` (Visible Area) to avoid colliding with Firefox's `Alt+F` menu bar.

---

## Changelog

### v1.3.1
- **Fixed Keyboard Shortcuts Across All Browsers:**
  - Changed Chromium full-page shortcut from `Alt+F` (which collided with Chrome/Edge's built-in `Alt+F` browser menu on Windows) to `Alt+Shift+F`, while keeping `Alt+S` and `Alt+V`.
  - Fixed `getActiveTab()` to query `{ active: true, lastFocusedWindow: true }` so shortcuts work reliably even with multiple windows or undocked DevTools.
  - Added live `chrome.commands.getAll()` shortcut detection in the popup with a 1-click **Fix Shortcuts** button opening `chrome://extensions/shortcuts` / `edge://extensions/shortcuts` if any shortcut is unassigned.
  - Added visual `!` badge feedback if a shortcut is pressed on a restricted browser page (`chrome://`, `edge://`, `about:`).
  - Pressing the area-capture shortcut while the selector is already open now cleanly toggles it off.
- **Fixed Editor & Export Bugs:**
  - Fixed `Undo` decrementing step badge counter when undoing non-step shapes.
  - Replaced blocking `window.prompt()` with an inline RTL/LTR-aware text input box with crisp contrast outline.
  - Fixed `printFinalImage()` closing the print window prematurely before print dialog spooling (`onafterprint`).
  - Increased Editor history sidebar limit from 24 to 40 items to match IndexedDB storage capacity.
  - Added automatic wake-up wait for sleeping/discarded tabs during **All Open Tabs → PDF**.
  - Updated Persian README version headers and shortcut documentation.
