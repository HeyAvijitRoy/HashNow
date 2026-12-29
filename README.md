# 🔐 HashNow – Client-Side Hash Generator & Verifier

[![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://HeyAvijitRoy.github.io/HashNow/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)  
[![Desktop Release](https://img.shields.io/badge/release-v1.0.0-green)](https://github.com/HeyAvijitRoy/HashNow/releases/tag/v1.0.0)

HashNow is a fast, clean, and privacy-respecting tool for generating and comparing cryptographic hashes — entirely in your browser or via a standalone desktop app.

---

## Features

- Supports **SHA-256**, **SHA-1**, and **MD5** (plus **SHA-512** in the WebApp)
- Drag & Drop File Support
- Text Hashing
- Auto-update on algorithm change
- One-click Copy to Clipboard
- Real-time Hash Comparison
- **100% Client-Side** — Nothing is uploaded, ever
- **Fully Offline** — No CDN; the WebApp keeps working offline after the first visit
- **Private** — File names, contents, text and hashes never leave the device. The website counts visits with Google Analytics, and its security policy blocks requests to any other server
- **Checksum Detection** — The WebApp picks the algorithm from the hash you paste, and shows where two hashes differ
- **Checksum Files** — In the WebApp, check many files against a `SHA256SUMS` file, or save one for your own files
- **Check Links** — `#sha256=<hash>` opens the WebApp with the expected hash filled in
- **Light & Dark Mode** — In the WebApp
- **Large Files** — The WebApp hashes in chunks, with progress and cancel
- Mobile-friendly (WebApp [docs]) & cross-platform (Desktop)

---

## WebApp Use Cases

- Verify file integrity (e.g. downloaded installers)
- Generate hashes for text-based security checks
- Compare generated hashes with known values
- Lightweight alternative to command-line tools

---

## Desktop App (v1.0.0)

Download the standalone Windows executables from the latest release:

- ⬇️ [HashNow-Portable-1.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v1.0.0/HashNow-Portable-1.0.0.exe) (no install required)  
- ⬇️ [HashNow-Setup-1.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v1.0.0/HashNow-Setup-1.0.0.exe) (installer)

### Building from Source (Desktop)

```bash
cd Desktop
npm install
npm start    # launch in development mode
npm install --save-dev electron-builder # Install Electron Builder for packaging the app into installer & portable .exe
npm run dist  # produces both portable and installer executables under dist/
```

---

## Tech Stack

- **WebApp**: Vanilla JavaScript and CSS, [hash-wasm](https://github.com/Daninet/hash-wasm)
- **Desktop**: Electron, SparkMD5 (fallback for MD5), Bootstrap 5 UI

---

## Local WebApp Development

```bash
git clone https://github.com/HeyAvijitRoy/HashNow.git
cd HashNow/docs
open index.html
```

Offline support needs a web server, so it is inactive when the file is opened directly.

Run the hashing tests from the repo root (Node 20+, nothing to install):

```bash
node --test tests/hasher.test.js
```

After changing any CSS or JS in `docs/`, update the versions in its links, or visitors may get old files:

```bash
node tools/stamp.js
```

After changing the help or guide texts, run `node tools/llms.js` to update `llms-full.txt`, and keep the questions in the page's JSON-LD the same as the visible ones. The tests check all three.

---

## License

[MIT License](https://opensource.org/licenses/MIT)

---

### ✍️ Crafted by

An [AvroPi Labs](https://avropi.com) project, built with ❤️ in NYC by [Avijit Roy](https://avijitroy.com). Crafted in idle time 🌀
