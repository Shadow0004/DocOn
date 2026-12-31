# FolioOffice

Private, offline-first Android office suite for Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF viewing, and document scanning — with no account required.

## Key Features
- **Offline Document Editing**: Create and edit DOCX, XLSX, PPTX, and CSV files locally via `ranuts/document` (based on ONLYOFFICE).
- **Scan to PDF**: Capture multi-page scans with Google ML Kit Document Scanner (requires Google Play services and a one-time on-device model download).
- **Native PDF Reader**: Fast Android `PdfRenderer` viewer with cached page rendering.
- **Material You Home & Quick Actions**: Bento home screen with system dynamic accent color, Drive-style `+` quick creation menu, and full-page Recent documents view.
- **Mobile Editor Controls**: Floating formatting toolbar with a gesture-friendly **Type** box (prefilled from active text boxes, spreadsheet cells, or selections) and image insertion.
- **Status & Built-In Updater**: Dynamic Online/Offline indicator and a Settings sheet that checks GitHub Releases for newer signed APKs.

## Privacy & Permissions
All document editing, scanning, and PDF reading run **100% locally on-device**. The WebView restricts requests strictly to local bundled assets and blocks all external network traffic (`403` for any non-appassets host).

- `INTERNET` and `ACCESS_NETWORK_STATE` permissions are used solely for the Online/Offline status pill and user-triggered GitHub Releases update checks in Settings.

## Installation
Download the latest signed APK from [GitHub Releases](https://github.com/Shadow0004/FolioOffice/releases) (or from GitHub Actions build artifacts).

Each release includes `SHA256SUMS.txt` so you can verify the APK checksum before installing:
```sh
sha256sum -c SHA256SUMS.txt
```

## Version & Branches
- Current version: **v0.2.7**
- `main`: FolioOffice Android suite
- `tauri-superdoc`: Folio Write (Word-only Tauri v2 + SuperDoc editor)

## License
GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
