# FolioOffice

Private, offline-first Android office suite for Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF viewing, and document scanning — with no account required.

## Key Features
- **Offline Document Editing**: Create and edit DOCX, XLSX, PPTX, and CSV files locally via `ranuts/document` (based on ONLYOFFICE), with local **Save** (IndexedDB + Android storage), **Save As** (`ACTION_CREATE_DOCUMENT`), and accessible ribbon **More** menus.
- **Scan to PDF**: Capture multi-page scans with Google ML Kit Document Scanner (requires Google Play services and a one-time on-device model download).
- **Native PDF Reader**: Fast Android `PdfRenderer` viewer with cached page rendering.
- **LastWave-Style Icon Nav & Deduplicated Recent**: Material You bento home screen with an icon-only 2-tab sliding-pill navigation bar (`Home` | `Recent`), theme-inverted Light/Dark/Dynamic colors, Drive-style `+` quick menu, and deduplicated Recent files with timestamps and format badges.
- **4-Way Monet Theme Switcher**: Switch between **System**, **Light**, **Dark**, and **Dynamic** (Android 12+ Wallpaper Monet palette) in Settings with matching Android system bars.
- **Live-Sync Mobile Type Box & Toolbar**: Auto-opens on cursor tap with gentle auto-zoom, debounced live sync into the workspace without closing the keyboard, **B / I / U**, **Font Size**, **Font Family**, tap-outside auto-apply, picture insertion, and Back-to-Home navigation.
- **In-App APK Auto-Updater**: Dynamic Online/Offline indicator, silent launch update check with a Settings gear badge and dismissible Home banner, plus in-app APK download progress and package installer handoff.

## Privacy & Permissions
All document editing, scanning, and PDF reading run **100% locally on-device**. The WebView restricts requests strictly to local bundled assets and blocks all external network traffic (`403` for any non-appassets host).

- `INTERNET` and `ACCESS_NETWORK_STATE` permissions are used solely for the Online/Offline status pill and GitHub Releases update checks/downloads.
- `REQUEST_INSTALL_PACKAGES` is used only when you choose to download and install an app update APK from GitHub Releases.

## Installation
Download the latest signed APK from [GitHub Releases](https://github.com/Shadow0004/FolioOffice/releases) (or from GitHub Actions build artifacts).

Each release includes `SHA256SUMS.txt` so you can verify the APK checksum before installing:
```sh
sha256sum -c SHA256SUMS.txt
```

## Version & Branches
- Current version: **v0.2.9**
- `main`: FolioOffice Android suite
- `tauri-superdoc`: Folio Write (Word-only Tauri v2 + SuperDoc editor)

## License
GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
