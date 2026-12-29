// Updates the installed app from the releases on GitHub. This is the only part
// of HashNow that goes online, in a network session separate from the page's.
// The portable version can't replace itself, so it is not updated here.
const { app, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs');
const path = require('node:path');

const FIRST_CHECK_MS = 5000;
const supported = app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE;
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

let getWindow;
let asked = false; // The user is waiting for an answer from the menu
let busy = false;
let readyVersion = null;

const show = (options) => dialog.showMessageBox(getWindow(), { title: 'HashNow', ...options });

function isAutomatic() {
  try {
    return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')).automaticUpdates !== false;
  } catch {
    return true;
  }
}

function setAutomatic(automaticUpdates) {
  try {
    fs.writeFileSync(settingsFile(), JSON.stringify({ automaticUpdates }));
  } catch (err) {
    show({ type: 'warning', message: 'This setting could not be saved.', detail: err.message });
  }
}

async function offerRestart() {
  const { response } = await show({
    message: `HashNow ${readyVersion} is ready to install.`,
    detail: 'You can restart now, or it will be installed when you close HashNow.',
    buttons: ['Restart now', 'Later'],
    defaultId: 0,
    cancelId: 1
  });
  if (response === 0) autoUpdater.quitAndInstall(true, true);
}

async function check(byUser) {
  asked ||= byUser;
  if (readyVersion) {
    if (byUser) offerRestart();
    return;
  }
  if (busy) return;
  busy = true;
  try {
    await autoUpdater.checkForUpdates();
  } catch { /* Handled by the error event */ }
}

function start(windowGetter) {
  getWindow = windowGetter;
  if (!supported) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-available', ({ version }) => {
    if (asked) show({ message: `Downloading HashNow ${version}.`, detail: 'You can keep working. HashNow tells you when it is ready.' });
    asked = false;
  });
  autoUpdater.on('update-not-available', () => {
    busy = false;
    if (asked) show({ message: 'You have the latest version.', detail: `HashNow ${app.getVersion()}` });
    asked = false;
  });
  autoUpdater.on('update-downloaded', ({ version }) => {
    busy = false;
    readyVersion = version;
    offerRestart();
  });
  autoUpdater.on('error', (err) => {
    busy = false;
    // Being offline is normal, so stay quiet unless the user asked
    if (asked) show({ type: 'warning', message: 'HashNow could not check for updates.', detail: `Check your internet connection and try again.\n\n${err.message.split('\n')[0]}` });
    asked = false;
  });

  if (isAutomatic()) setTimeout(() => check(false), FIRST_CHECK_MS);
}

const menuItems = () => (supported
  ? [
    { label: 'Check for updates', click: () => check(true) },
    { label: 'Update automatically', type: 'checkbox', checked: isAutomatic(), click: (item) => setAutomatic(item.checked) }
  ]
  : []);

module.exports = { start, menuItems };
