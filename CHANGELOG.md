# Changelog

## v1.3.1
- Fixed: Chromium full-page shortcut changed to `Alt+Shift+F` to avoid Windows browser `Alt+F` menu conflict (`Alt+S` and `Alt+V` preserved; Firefox uses `Ctrl+Alt+S/F/V`).
- Fixed: `getActiveTab()` now queries `lastFocusedWindow: true` for reliable shortcut execution across windows and DevTools.
- Added: Live `chrome.commands.getAll()` shortcut display and unassigned-shortcut warning banner in the popup, plus `!` badge feedback on restricted pages.
- Fixed: Area selector shortcut now toggles the overlay off if pressed while already active.
- Fixed: Editor Undo no longer decrements step badge numbers for non-step annotations.
- Fixed: Replaced blocking `window.prompt()` with an RTL/LTR-aware inline text input box.
- Fixed: Editor sidebar now displays all 40 stored captures (matching IndexedDB limit), and print window waits for `onafterprint`.
- Fixed: Sleeping/discarded tabs now finish loading before capture in "All Open Tabs → PDF".
- Fixed: Updated Persian README version header and shortcut documentation.

## v1.3.0
- Fixed: logo missing in popup/editor; Persian version badge; Firefox event page manifest; optional host access for multi-tab PDF; overlay cleanup; non-null windowId; offline fonts; 40-item history cap.
