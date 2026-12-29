<div align="center">

<a href="https://avijitroy.com/HashNow/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/logo-dark.svg">
    <img src=".github/images/logo-light.svg" alt="HashNow logo" width="96" height="96">
  </picture>
</a>

# HashNow

**Check that a file is the one you wanted.**

Calculate and verify SHA-256, SHA-512, SHA-1 and MD5 checksums on your own device. Your files are never uploaded.

[![Release](https://img.shields.io/github/v/release/HeyAvijitRoy/HashNow?style=flat-square&color=17633d)](https://github.com/HeyAvijitRoy/HashNow/releases/latest) [![Downloads](https://img.shields.io/github/downloads/HeyAvijitRoy/HashNow/total?style=flat-square&color=263f39)](https://github.com/HeyAvijitRoy/HashNow/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-856344?style=flat-square)](LICENSE)

[![Open in your browser](https://img.shields.io/badge/Open_in_your_browser-17633d?style=for-the-badge&logo=googlechrome&logoColor=white)](https://avijitroy.com/HashNow/) [![Download for Windows](https://img.shields.io/badge/Download_for_Windows-263f39?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmZiI+PHBhdGggZD0iTTIgMmg5LjV2OS41SDJ6TTEyLjUgMkgyMnY5LjVoLTkuNXpNMiAxMi41aDkuNVYyMkgyek0xMi41IDEyLjVIMjJWMjJoLTkuNXoiLz48L3N2Zz4=)](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Setup-2.0.0.exe)

[Features](#-features) &nbsp;•&nbsp; [Windows app](#-windows-app) &nbsp;•&nbsp; [Privacy](#-privacy) &nbsp;•&nbsp; [Development](#%EF%B8%8F-development) &nbsp;•&nbsp; [Checksum guide](https://avijitroy.com/HashNow/guide/)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/screenshot-dark.png">
  <img src=".github/images/screenshot-light.png" alt="HashNow showing that a file matches its SHA-256 checksum" width="820">
</picture>

</div>

## ✨ Features

| Feature | What it does |
|---|---|
| ✅ **Compare with a published hash** | Paste it, and HashNow picks the algorithm, says whether the file matches, and marks where the hashes differ |
| 📚 **Check many files at once** | Against a checksum file such as `SHA256SUMS`, or save one for your own files |
| 🔗 **Share check links** | `https://avijitroy.com/HashNow/#sha256=<hash>` opens HashNow with the expected hash filled in |
| 🚀 **Large files** | Read in small parts, with progress and cancel, so files over 2 GB work |
| 📴 **Works offline** | After your first visit, or with the Windows app |
| 🌗 **Light and dark mode** | On computers and phones |

New to checksums? Read [how to verify a file's checksum](https://avijitroy.com/HashNow/guide/) on Windows, Mac and Linux.

## 🪟 Windows app

| Download | What you get |
|---|---|
| [HashNow-Setup-2.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Setup-2.0.0.exe) | Adds **Verify with HashNow** to the right-click menu of files, and updates itself |
| [HashNow-Portable-2.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Portable-2.0.0.exe) | Runs without installing. No right-click menu, and no automatic updates |

The app is for 64-bit Windows 10 and 11. It is not code-signed yet, so Windows may warn about an unknown publisher. You can check your download against `SHA256SUMS` in the [release](https://github.com/HeyAvijitRoy/HashNow/releases/latest).

## 🔒 Privacy

- File names, file contents, text and hashes never leave your device.
- The website counts visits with Google Analytics. Its security policy blocks requests to any other server.
- The Windows app has no analytics. The installed version connects to GitHub to update itself, which you can switch off in the Help menu. Apart from that, it does not go online.

## 🛠️ Development

| Folder | What is in it |
|---|---|
| `docs/` | The website: plain HTML, CSS and JavaScript, with [hash-wasm](https://github.com/Daninet/hash-wasm) for hashing |
| `app/` | The Windows app: the website in an [Electron](https://www.electronjs.org/) window |
| `tools/` | Scripts that keep generated parts of the website up to date |
| `tests/` | Tests |

To work on the website, open `docs/index.html` in a browser. Offline support needs a web server.

Run the tests with Node 22 or later. There is nothing to install:

```bash
node --test tests/hasher.test.js
```

After changing the website, run these, or the tests will fail:

```bash
node tools/llms.js    # copies the help and guide texts to llms-full.txt
node tools/stamp.js   # updates the versions in CSS and JS links, so caches never serve old files
```

The questions in the JSON-LD of `docs/index.html` must stay the same as the visible ones.

### Windows app

The build copies the website into `app/site/`, so make changes in `docs/`.

```bash
cd app
npm install
npm start      # run it
npm run dist   # make the installer and the portable version in app/dist/
```

### Releasing

1. Change the version in `app/package.json`, and in the download links in this file and `docs/index.html`.
2. Run `npm run dist`.
3. Create a GitHub release with the tag `v<version>`, and add both `.exe` files, the `.blockmap` file, `latest.yml` and a `SHA256SUMS` file.
4. Push to `main`, which publishes the website.

Installed apps find the new version through `latest.yml` and install it, so test a release before publishing it.

## ☕ Support HashNow

HashNow is free, open source, and ad-free. If it’s saved you time, buying me a coffee helps me keep improving it.

[![Support HashNow on Ko-fi](https://img.shields.io/badge/Ko--fi-99423D?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/heyavijitroy) [![Support HashNow with PayPal](https://img.shields.io/badge/PayPal-273B66?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/donate/?business=BH8LPC5J78KAQ&no_recurring=0&item_name=HashNow+is+free%2C+open+source%2C+and+ad-free.+If+it%E2%80%99s+saved+you+time%2C+buying+me+a+coffee+helps+me+keep+improving+it.&currency_code=USD)

## 📄 License

[MIT](LICENSE)

<div align="center">
<br>

<a href="https://avropi.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/by-avropi-labs-for-dark.svg">
    <img src="docs/images/by-avropi-labs-for-light.svg" alt="by AvroPi Labs" width="234" height="44">
  </picture>
</a>

Made in New York by [Avijit Roy](https://avijitroy.com)

</div>
