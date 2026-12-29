# HashNow

[![Website](https://img.shields.io/badge/website-avijitroy.com%2FHashNow-263f39)](https://avijitroy.com/HashNow/)
[![Release](https://img.shields.io/github/v/release/HeyAvijitRoy/HashNow?color=17633d)](https://github.com/HeyAvijitRoy/HashNow/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-856344)](LICENSE)

Check that a file is the one you wanted. HashNow calculates and verifies SHA-256, SHA-512, SHA-1 and MD5 checksums on your own device, so your files are never uploaded.

**[Open HashNow in your browser](https://avijitroy.com/HashNow/)** or **[download it for Windows](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Setup-2.0.0.exe)**

![HashNow showing that a file matches its SHA-256 checksum](docs/images/share.png)

## Features

- **Compare with a published hash.** Paste it, and HashNow picks the algorithm, says whether the file matches, and marks where the hashes differ.
- **Check many files at once** against a checksum file such as `SHA256SUMS`, or save one for your own files.
- **Share check links.** `https://avijitroy.com/HashNow/#sha256=<hash>` opens HashNow with the expected hash filled in.
- **Large files.** Files are read in small parts, with progress and cancel, so files over 2 GB work.
- **Works offline**, in light and dark mode, on computers and phones.

New to checksums? Read [how to verify a file's checksum](https://avijitroy.com/HashNow/guide/) on Windows, Mac and Linux.

## Windows app

| Download | |
|---|---|
| [HashNow-Setup-2.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Setup-2.0.0.exe) | Adds **Verify with HashNow** to the right-click menu of files, and updates itself |
| [HashNow-Portable-2.0.0.exe](https://github.com/HeyAvijitRoy/HashNow/releases/download/v2.0.0/HashNow-Portable-2.0.0.exe) | Runs without installing. No right-click menu, and no automatic updates |

The app is for 64-bit Windows 10 and 11. It is not code-signed yet, so Windows may warn about an unknown publisher. You can check your download against `SHA256SUMS` in the [release](https://github.com/HeyAvijitRoy/HashNow/releases/latest).

## Privacy

- File names, file contents, text and hashes never leave your device.
- The website counts visits with Google Analytics. Its security policy blocks requests to any other server.
- The Windows app has no analytics. The installed version connects to GitHub to update itself, which you can switch off in the Help menu. Apart from that, it does not go online.

## Development

| Folder | |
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

## License

[MIT](LICENSE)

An [AvroPi Labs](https://avropi.com) project by [Avijit Roy](https://avijitroy.com).
