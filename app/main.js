const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, protocol, session, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const updates = require('./updates');

const ORIGIN = 'app://hashnow';
const SITE = path.join(__dirname, 'site');
const MAX_READ = 8 * 1024 * 1024;
// Explorer starts the app once per selected file; wait to open them together
const COLLECT_MS = 400;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

let win = null;
let pageReady = false;
let waiting = []; // Paths that still have to be handed to the page
let collectTimer;
// The page only gets an id for each file, and can read nothing else
const openFiles = new Map();
let nextId = 1;

// A real origin, unlike file://, so the site's links and security policy work
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

const filesFrom = (args, folder) => args
  .filter((arg) => arg && !arg.startsWith('-'))
  .map((arg) => path.resolve(folder, arg));

const ownFiles = filesFrom(process.argv.slice(app.isPackaged ? 1 : 2), process.cwd());

if (!app.requestSingleInstanceLock({ files: ownFiles })) {
  app.quit();
} else {
  start();
}

async function serve(request) {
  const url = new URL(request.url);
  let file = path.normalize(path.join(SITE, decodeURIComponent(url.pathname)));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (url.host !== 'hashnow' || !file.startsWith(SITE + path.sep)) {
    return new Response('Not found', { status: 404 });
  }
  try {
    return new Response(await fs.readFile(file), {
      headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

function openPaths(paths) {
  waiting.push(...paths);
  clearTimeout(collectTimer);
  collectTimer = setTimeout(sendFiles, COLLECT_MS);
}

async function sendFiles() {
  if (!pageReady || !waiting.length) return;
  const paths = [...new Set(waiting)];
  waiting = [];
  const files = [];
  const failed = [];
  for (const file of paths) {
    try {
      const stat = await fs.stat(file);
      if (!stat.isFile()) throw new Error('Not a file');
      const id = nextId++;
      openFiles.set(id, file);
      files.push({ id, name: path.basename(file), size: stat.size });
    } catch {
      failed.push(file);
    }
  }
  if (files.length) win.webContents.send('files', files);
  if (failed.length) {
    dialog.showMessageBox(win, { type: 'warning', message: 'These could not be opened as files:', detail: failed.join('\n') });
  }
}

async function readFile(event, id, offset, length) {
  const file = openFiles.get(id);
  if (!file || !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length) || length < 0 || length > MAX_READ) {
    throw new Error('Invalid read');
  }
  const handle = await fs.open(file);
  try {
    const data = new Uint8Array(length);
    let done = 0;
    while (done < length) {
      const { bytesRead } = await handle.read(data, done, length - done, offset + done);
      // Never give a hash of only part of a file
      if (!bytesRead) throw new Error('The file became shorter while it was read');
      done += bytesRead;
    }
    return data.buffer;
  } finally {
    await handle.close();
  }
}

function openExternal(url) {
  if (url.startsWith('https://')) shell.openExternal(url);
}

function createMenu() {
  const chooseFiles = async () => {
    const { filePaths } = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
    if (!filePaths.length) return;
    if (new URL(win.webContents.getURL()).pathname !== '/') await win.loadURL(`${ORIGIN}/`);
    openPaths(filePaths);
  };
  const about = () => dialog.showMessageBox(win, {
    type: 'info',
    title: 'About HashNow',
    message: `HashNow ${app.getVersion()}`,
    detail: `By Avijit Roy, AvroPi Labs\nMIT License\n\nElectron ${process.versions.electron}`
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [{ label: 'Open files…', accelerator: 'Ctrl+O', click: chooseFiles }, { type: 'separator' }, { role: 'quit' }] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    {
      label: 'Help',
      submenu: [
        { label: 'How to verify a checksum', click: () => win.loadURL(`${ORIGIN}/guide/`) },
        { label: 'HashNow website', click: () => openExternal('https://avijitroy.com/HashNow/') },
        ...updates.menuItems(),
        { type: 'separator' },
        { label: 'About HashNow', click: about }
      ]
    }
  ]));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 900,
    minWidth: 380,
    minHeight: 500,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#14211e' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      spellcheck: false // It would download dictionaries
    }
  });
  const { webContents } = win;
  webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${ORIGIN}/`)) {
      event.preventDefault();
      openExternal(url);
    }
  });
  webContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) pageReady = false;
  });
  win.loadURL(`${ORIGIN}/`);
}

function start() {
  app.on('second-instance', async (_, argv, folder, { files }) => {
    if (win.isMinimized()) win.restore();
    win.focus();
    if (files.length && new URL(win.webContents.getURL()).pathname !== '/') await win.loadURL(`${ORIGIN}/`);
    openPaths(files);
  });
  app.on('window-all-closed', () => app.quit());

  ipcMain.on('ready', () => {
    pageReady = true;
    sendFiles();
  });
  ipcMain.handle('read', readFile);

  app.whenReady().then(() => {
    protocol.handle('app', serve);
    // The page that handles the files can't go online. Only updates.js can,
    // which uses a session of its own.
    session.defaultSession.webRequest.onBeforeRequest(({ url }, callback) => {
      callback({ cancel: !/^(app|blob|data|devtools):/.test(url) });
    });
    session.defaultSession.setPermissionRequestHandler((_, permission, callback) => {
      callback(permission === 'clipboard-sanitized-write');
    });
    waiting = ownFiles;
    createMenu();
    createWindow();
    updates.start(() => win);
  });
}
