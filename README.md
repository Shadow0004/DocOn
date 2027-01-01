# FolioOffice

Private, offline-first Android office suite for Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF viewing, and document scanning — with no account required.

## Key Features
- **Offline Document Editing**: Create and edit DOCX, XLSX, PPTX, and CSV files locally via `ranuts/document` (based on ONLYOFFICE), with local **Save** (IndexedDB + Android storage), separate-file **Save As** / PDF export via per-format URI tracking (`ACTION_CREATE_DOCUMENT`), and Excel cell commit + silent 20s / background auto-recovery into Recent.
- **Word Portrait Toolbar & Fit-to-Width**: Word automatically lays out its portrait toolbar at landscape width (`width=720`) so the `⋯` (**More**) menu and ribbon tools open cleanly without clipping, with automatic Fit-to-Width on load, keyboard/viewport resize, and canvas cursor taps (while respecting manual pinch-zoom).
- **Excel Mini-Grid Type Box & Formula Suggestions**: Selecting a spreadsheet cell opens a theme-aware 3×4 mini-grid Type box with direct cell switching, formula-bar single-line mode (`#ce-cell-content`), immediate formula commit/evaluation, and 52+ tappable Excel formula auto-suggestions (`=SUM`, `=IF`, `=VLOOKUP`, `=XLOOKUP`, etc.).
- **Scan to PDF**: Capture multi-page scans with Google ML Kit Document Scanner (requires Google Play services and a one-time on-device model download).
- **Native PDF Reader**: Fast Android `PdfRenderer` viewer with cached page rendering.
- **Home, Full-Page Swipe & Enlarged ALL-CAPS Nav Pill**: Material You bento home screen with an offline Quote of the Day (with 5-tap / long-press easter egg), full-viewport horizontal swipe between **Home** and **Recent**, and an enlarged (`54px`) sliding nav pill displaying bold ALL-CAPS labels (`HOME` | `RECENT`) when settled.
- **Deduplicated Recent with File Sizes**: Recent documents deduplicated by filename with formatted modified timestamps, calculated file sizes (`B` / `KB` / `MB`), and format badges.
- **4-Way Monet Theme Switcher**: Switch between **System**, **Light**, **Dark**, and **Dynamic** (Android 12+ Wallpaper Monet palette) in Settings with tap-outside dismissal and matching Android system bars.
- **Live-Sync Mobile Type Box & PowerPoint Auto-Open**: Word and PowerPoint auto-open the rich **B / I / U**, **Font Size**, and **Font Family** Type box on cursor/text-box tap with gentle auto-zoom, debounced live sync without closing the keyboard, tap-outside auto-apply, and picture insertion.
- **Real-Time Status, Fast Startup & In-App Updater**: Live `ConnectivityManager` Online/Offline pill updates, uncompressed script/WASM asset packaging (`noCompress`), immutable asset caching and low-priority Home prefetching, silent launch update check with a Settings badge and dismissible Home banner, and in-app APK download + package installer handoff.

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
- Current version: **v0.3.1**
- `main`: FolioOffice Android suite
- `tauri-superdoc`: Folio Write (Word-only Tauri v2 + SuperDoc editor)

## License
GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
