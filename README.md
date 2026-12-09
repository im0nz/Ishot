<div align="center">

<img src="icons/icon128.png" alt="iShot Logo" width="84" height="84" />

# iShot — Smart Screenshot & PDF Studio

**Fast, lightweight, 100% private Chrome Extension (Manifest V3) for instant area/element capture, full scrolling pages, on-the-fly browser frames, one-click clipboard copy, annotations, and PDF export.**

[🇮🇷 مستندات کامل فارسی (README.fa.md)](README.fa.md) • [🌐 Website: imonz.ir](https://imonz.ir)

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-38bdf8?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20%26%20Local-10b981?style=flat-square)](#privacy--security)
[![Bilingual](https://img.shields.io/badge/Language-English%20%2F%20%D9%81%D8%A7%D8%B1%D8%B3%DB%8C-0f172a?style=flat-square)](#bilingual-interface-en--fa)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](LICENSE)

</div>

---

## ✨ Key Features

- **🎯 Smart Element Snap & Area Selection (`Alt + S`)**:
  - **Firefox-style Element Detection**: Hover over any webpage block (card, table, form, image) to highlight it automatically and snap with a single click—or click & drag to select a custom region.
  - **4× Pixel Magnifier (Loupe)**: Real-time circular zoom lens with pixel crosshair and exact `W × H` dimensions for pixel-accurate cropping.
- **📋 Instant One-Click Clipboard Copy**:
  - Copy any captured region directly to your clipboard as a crisp PNG (`Enter` or **Copy** button) without saving unnecessary files to disk.
- **🖼️ On-the-Fly Browser Frame Toggle**:
  - Toggle a sleek macOS/Chrome window frame (window controls, domain bar, soft drop shadow) **live on screen** before copying or downloading—never forced permanently.
- **📜 Full Scrolling Page Capture (`Alt + F`)**:
  - Smoothly scrolls the entire page, triggers lazy-loaded images, **automatically hides `fixed`/`sticky` headers** after the top fold to prevent duplicate bars, and stitches everything seamlessly on a high-DPI canvas.
- **⏱️ Delayed Capture (3-Second Countdown)**:
  - Gives you 3 seconds to open dropdown menus, hover tooltips, or context menus before freezing the screen for selection.
- **🗂️ Batch Capture All Open Tabs → PDF**:
  - Captures all open tabs in the current window and combines them into a single multi-page PDF or individual downloads.
- **✏️ Built-in Annotation Studio**:
  - **Rectangle**, **Arrow**, **Freehand Pen**, **Quick Blur / Redact** (pixelate sensitive info like card numbers/passwords), **Auto-Incrementing Step Badges (`1, 2, 3...`)**, **Text**, and unlimited **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`).
- **📄 Zero-Dependency PDF & Multi-Format Export**:
  - Export as **PNG**, **JPEG**, **WebP**, **Single-Page Fit PDF**, **Multi-Page A4 PDF**, or **Print**.
- **🔒 100% Private & Offline History**:
  - All captures and local history are stored exclusively in your browser's `IndexedDB`. Zero external servers, zero analytics, zero tracking.

---

## 🌐 Bilingual Interface (EN / FA)

- **Default Language**: **English (`LTR`)**
- **Instant Switcher**: Click the **`فا` / `EN`** button in the popup or studio top bar at any time to switch the entire interface direction (`LTR` ↔ `RTL`) and labels between English and Persian.

---

## 🚀 Installation (Developer Mode)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/imonz/iShot.git
   ```
2. Open Google Chrome (or Edge / Brave) and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `iShot-by-imonz` folder.
5. Pin **iShot** to your toolbar and start capturing!

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + S` | Start Area / Smart Element Selection |
| `Alt + F` | Capture Full Scrolling Page |
| `Alt + V` | Capture Visible Area |
| `Enter` *(in selection)* | Copy selected area directly to Clipboard |
| `Ctrl + S` *(in selection)* | Save selected area as PNG |
| `Esc` *(in selection)* | Cancel selection |
| `Ctrl + Z` / `Ctrl + Shift + Z` | Undo / Redo in Studio Editor |

---

## 📁 Project Structure

```text
iShot-by-imonz/
├── manifest.json          # Chrome Extension Manifest V3 configuration
├── background.js          # Service worker (tab capture, scroll orchestration, shortcuts)
├── _locales/
│   ├── en/messages.json   # Chrome Web Store English localization
│   └── fa/messages.json   # Chrome Web Store Persian localization
├── popup/
│   ├── popup.html         # Quick-action popup UI
│   ├── popup.css          # Dark minimalist glass styling
│   └── popup.js           # Popup controls & language toggle
├── content/
│   ├── selector.css       # Overlay, magnifier & floating toolbar styles
│   └── selector.js        # Smart DOM snap, 4x loupe, live frame toggle & clipboard copy
├── editor/
│   ├── editor.html        # Full annotation studio & history sidebar
│   ├── editor.css         # Studio layout & responsive styles
│   └── editor.js          # Canvas tools, blur/redact, stitcher & exports
├── utils/
│   ├── i18n.js            # Bilingual EN/FA dictionary & storage sync
│   ├── storage.js         # Offline IndexedDB history manager
│   └── pdf-builder.js     # Zero-dependency binary PDF 1.4 generator
├── icons/                 # Extension icons (16, 32, 48, 128 px)
├── README.md              # English Documentation (Default)
├── README.fa.md           # Persian Documentation (مستندات فارسی)
└── LICENSE                # MIT License
```

---

## 🔒 Privacy & Security

**iShot** operates **100% locally** on your machine. Screenshots are never uploaded to any cloud or third-party server. Local history uses browser `IndexedDB` and can be cleared with a single click.

---

## 👨‍💻 Author

Created by **imonz** — [https://imonz.ir](https://imonz.ir)
