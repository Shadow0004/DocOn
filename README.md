# FolioOffice

Private, offline-first Android office suite for Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF viewing, and document scanning — with no account required.

## Key Features
- **Offline Document Editing**: Create and edit DOCX, XLSX, PPTX, and CSV files locally via `ranuts/document` (based on ONLYOFFICE), with local **Save** (IndexedDB + Android storage), separate-file **Save As** / PDF export via per-format URI tracking (`ACTION_CREATE_DOCUMENT`), and Excel cell commit + silent 20s / background auto-recovery into Recent.
- **Unified Zoomed-Out Ribbon Layout**: Word, Excel, PowerPoint, and PDF viewer share a unified portrait layout (`width=720` with locked viewport scaling) so ribbon tools and the `File` menu remain crisp, with keyboard-safe `⋮ More` menu handling (automatically dismissing the keyboard before opening the menu) and automatic Fit-to-Width in Word.
- **Mobile Type Box (Manual / Automatic)**: Choose **Manual** (default) or **Automatic** Type box opening in Settings. Includes a unified theme-aware `#fx-type` box for Word and PowerPoint (**B / I / U**, font size controls, font family selector, **Done** / tap-outside commit, and picture insertion) and an Excel 3×4 mini-grid `#fx-grid` box with formula-bar mode, syntax hints, 52+ formula auto-suggestions, tap/drag range picking (`A1:A100`), automatic closing parentheses, and auto-hide when menus open.
- **PDF Viewing & Recent History**: Open PDFs from `+ → Read PDF` in the zoomable viewer with the most recent 10 PDFs logged automatically into **Recent** (newest first, with size and format badge), alongside fast native `PdfRenderer` support and automatic toolbar hiding on PDFs and File menus.
- **Scan to PDF**: Capture multi-page scans with Google ML Kit Document Scanner (requires Google Play services and a one-time on-device model download).
- **Home, Full-Page Swipe & Sliding-Pill Controls**: Material You bento home screen with an offline Quote of the Day (with 5-tap / long-press easter egg), full-viewport swipe navigation between **Home** and **Recent**, enlarged ALL-CAPS nav pill (`HOME` | `RECENT`), deduplicated Recent entries with timestamps and file sizes, and sliding-pill selectors in Settings for **Appearance** (**System**, **Light**, **Dark**, **Dynamic** Monet) and **Type box opening**.
- **Fast Offline Startup & In-App Updater**: Skips the 15-second offline Service Worker controller wait on local assets, caches static WASM/JS bundles cleanly while keeping APK size trimmed, displays live `ConnectivityManager` Online/Offline status, and supports GitHub Releases update checks with in-app APK installation.

## Privacy & Permissions
All document editing, scanning, and PDF reading run **100% locally on-device**. The WebView restricts requests strictly to local bundled assets (`appassets.androidplatform.net`) and blocks all external network traffic (`403` for any non-appassets host).

- `INTERNET` and `ACCESS_NETWORK_STATE` permissions are used solely for the live Online/Offline status pill and GitHub Releases update checks/downloads.
- `REQUEST_INSTALL_PACKAGES` is used only when you choose to download and install an app update APK from GitHub Releases.

## Installation
Download the latest signed APK from [GitHub Releases](https://github.com/Shadow0004/FolioOffice/releases) (or from GitHub Actions build artifacts).

Each release includes `SHA256SUMS.txt` so you can verify the APK checksum before installing:
```sh
sha256sum -c SHA256SUMS.txt
```

## Version & Branches
- Current version: **v0.5.0**
- `main`: FolioOffice Android suite
- `tauri-superdoc`: Folio Write (Word-only Tauri v2 + SuperDoc editor)

## License
GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
