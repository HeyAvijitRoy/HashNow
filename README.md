# 🔐 HashNow – Client-Side Hash Generator & Verifier

[![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://HeyAvijitRoy.github.io/HashNow/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)  
[![Desktop Release](https://img.shields.io/badge/release-v2.0.0-green)](https://github.com/HeyAvijitRoy/HashNow/releases/latest)

HashNow is a fast, clean, and privacy-respecting tool for generating and comparing cryptographic hashes — entirely in your browser or via a standalone desktop app.

---

## Features

- Supports **SHA-256**, **SHA-512**, **SHA-1**, and **MD5**
- Drag & Drop File Support
- Text Hashing
- Auto-update on algorithm change
- One-click Copy to Clipboard
- Real-time Hash Comparison
- **100% Client-Side** — Nothing is uploaded, ever
- **Fully Offline** — No CDN; the website keeps working offline after the first visit
- **Private** — File names, contents, text and hashes never leave the device. The website (not the app) counts visits with Google Analytics, and its security policy blocks requests to any other server
- **Checksum Detection** — HashNow picks the algorithm from the hash you paste, and shows where two hashes differ
- **Checksum Files** — Check many files against a `SHA256SUMS` file, or save one for your own files
- **Check Links** — `#sha256=<hash>` opens the website with the expected hash filled in
- **Light & Dark Mode**
- **Large Files** — Hashes in chunks, with progress and cancel
- Mobile-friendly (WebApp [docs]) & a Windows app

---

## WebApp Use Cases

- Verify file integrity (e.g. downloaded installers)
- Generate hashes for text-based security checks
- Compare generated hashes with known values
- Lightweight alternative to command-line tools

---

## Windows App

Download it from the [latest release](https://github.com/HeyAvijitRoy/HashNow/releases/latest):

- **HashNow-Setup** installs the app and adds **Verify with HashNow** to the right-click menu of files.
- **HashNow-Portable** runs without installing, and without the right-click menu.

The app has everything the website has, without analytics. The installed version updates itself from the releases here, which you can switch off in the Help menu. The portable version does not update itself. Apart from that, the app never connects to the internet.

The files are not code-signed yet, so Windows SmartScreen may warn about an unknown publisher. Check the download against the `SHA256SUMS` file of the release.

### Building from Source

The app is the website from `docs/` in an Electron window. The build copies it, so change things there and not in `app/site/`.

```bash
cd app
npm install
npm start      # run it
npm run dist   # make the installer and the portable .exe in app/dist/
```

A release needs both `.exe` files, `latest.yml` and the `.blockmap` file from `app/dist/`. Installed apps find the update through `latest.yml`.

---

## Tech Stack

- **WebApp**: Vanilla JavaScript and CSS, [hash-wasm](https://github.com/Daninet/hash-wasm)
- **Windows app**: Electron, with the same code as the WebApp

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
