# FolioOffice

Private, offline-first Android office suite for Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF viewing, and document scanning — with no account required.

## Key Features
- **Offline Document Editing**: Create and edit DOCX, XLSX, PPTX, and CSV files locally via `ranuts/document` (based on ONLYOFFICE), with local **Save** (IndexedDB + Android storage), separate-file **Save As** / PDF export via per-format URI tracking (`ACTION_CREATE_DOCUMENT`), and Excel cell commit + silent 20s / background auto-recovery into Recent.
- **Unified Wide Ribbon & Fit-to-Width**: Word, Excel, and PowerPoint automatically lay out portrait toolbars and File menus at landscape width (`width=720`) with a locked viewport scale so ribbon controls and `⋯` (**More**) menus stay crisp without clipping, alongside automatic Fit-to-Width in Word (while respecting manual pinch-zoom).
- **Excel Mini-Grid Type Box, Formula Hints & Range Picker**: Selecting a spreadsheet cell opens a theme-aware 3×4 mini-grid Type box (scaled consistently in wide layout) with live cell preview, direct cell switching, formula-bar single-line mode (`#ce-cell-content`), parameter syntax hints, 52+ Excel formula auto-suggestions (`=SUM`, `=IF`, `=VLOOKUP`, `=XLOOKUP`, etc.), tap-two-cells / drag range selection (`A1:A100`), automatic closing parenthesis completion (`=SUM(A1:A2` → `=SUM(A1:A2)`), immediate formula evaluation, and automatic hiding when opening `File`, `Download As`, `Print`, or ribbon menus.
- **Scan to PDF**: Capture multi-page scans with Google ML Kit Document Scanner (requires Google Play services and a one-time on-device model download).
- **Zoomable PDF Viewer**: Open PDFs from `+ → Read PDF` via the file picker in the zoomable local ONLYOFFICE PDF viewer (plus fast native `PdfRenderer` support), automatically hiding the floating toolbar while viewing PDFs or open File menus.
- **Home, Full-Page Swipe & Enlarged ALL-CAPS Nav Pill**: Material You bento home screen with an offline Quote of the Day (clean attributions & 5-tap / long-press easter egg), full-viewport horizontal swipe between **Home** and **Recent**, and an enlarged (`54px`) sliding nav pill displaying bold ALL-CAPS labels (`HOME` | `RECENT`) when settled.
- **Deduplicated Recent with File Sizes**: Recent documents deduplicated by filename with formatted modified timestamps, calculated file sizes (`B` / `KB` / `MB`), and format badges.
- **4-Way Monet Theme Switcher**: Switch between **System**, **Light**, **Dark**, and **Dynamic** (Android 12+ Wallpaper Monet palette) in Settings with tap-outside dismissal and matching Android system bars.
- **Unified Word & PowerPoint Type Box**: Word and PowerPoint auto-open a sleek theme-aware `#fx-type` box (scaled for Word portrait `width=720`) on paragraph or slide text-box tap with **B / I / U**, font size controls, font family dropdown, single clean commit on **Done** or tap-outside, and picture insertion.
- **Real-Time Status, Fast Startup & Smaller APK**: Eliminates the 15-second offline Service Worker controller wait on `appassets.androidplatform.net` for instant document loads, pairs with compressed `.js` assets (`noCompress` limited to `wasm` & `br` for a ~70 MB smaller APK), live `ConnectivityManager` Online/Offline pill updates, immutable asset caching and low-priority Home prefetching, silent launch update check with a Settings badge and dismissible Home banner, and in-app APK download + package installer handoff.

## Privacy & Permissions
All document editing, scanning, and PDF reading run **100% locally on-device**. The WebView restricts requests strictly to local bundled assets and blocks all external network traffic (`403` for any non-appassets host).

- `INTERNET` and `ACCESS_NETWORK_STATE` permissions are used solely for the live Online/Offline status pill and GitHub Releases update checks/downloads.
- `REQUEST_INSTALL_PACKAGES` is used only when you choose to download and install an app update APK from GitHub Releases.

## Installation
Download the latest signed APK from [GitHub Releases](https://github.com/Shadow0004/FolioOffice/releases) (or from GitHub Actions build artifacts).

Each release includes `SHA256SUMS.txt` so you can verify the APK checksum before installing:
```sh
sha256sum -c SHA256SUMS.txt
```

## Version & Branches
- Current version: **v0.4.1**
- `main`: FolioOffice Android suite
- `tauri-superdoc`: Folio Write (Word-only Tauri v2 + SuperDoc editor)

## License
GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
