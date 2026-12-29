const $ = (id) => document.getElementById(id);

const textInput = $('textInput');
const fileInput = $('fileInput');
const fileDropZone = $('fileDropZone');
const algorithmField = $('algorithm');
const algorithmOptions = document.querySelectorAll('input[name="algorithm"]');
const band = $('band');
const progressPanel = $('progressPanel');
const compareInput = $('compareInput');
const toast = $('toast');

const PROGRESS_DELAY_MS = 200;
const MAX_LIST_SIZE = 5 * 1024 * 1024;
const WEAK = ['SHA-1', 'MD5'];
const LINK_KEYS = { 'SHA-256': 'sha256', 'SHA-512': 'sha512', 'SHA-1': 'sha1', 'MD5': 'md5' };

// What the user gave us. Everything on the page is drawn from this by render().
// An item is { file, results, error, percent, row }, with results by algorithm:
// { hash, ms }. Results stay with their file, so nothing is hashed twice.
let items = [];
let checksums = null; // { name, entries } once a checksum file is loaded
let textResult = null; // { hash, ms, algorithm }
let textFailed = false;
let cancelled = false;
let running = false;

// Every new job gets a new number. A job whose number is out of date must stop:
// its input or algorithm is no longer what the user sees.
let currentJob = 0;
let progressTimer;
let toastTimer;

/* ---------- Helpers ---------- */

const plural = (count, word) => `${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;

function formatSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let unit = 0;
  while (bytes >= 1024 && unit < units.length - 1) {
    bytes /= 1024;
    unit++;
  }
  return `${unit ? bytes.toFixed(1) : bytes} ${units[unit]}`;
}

function formatDuration(ms) {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show-toast');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show-toast'), 2500);
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast('The browser blocked copying. Select the hash and copy it yourself.');
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ---------- What the state means ---------- */

const getAlgorithm = () => [...algorithmOptions].find((option) => option.checked).value;

function setAlgorithm(algorithm) {
  for (const option of algorithmOptions) option.checked = option.value === algorithm;
}

const isListMode = () => checksums !== null || items.length > 1;

const entriesFor = (item) => checksums.entries.filter((entry) => entry.name === item.file.name);

function algorithmFor(item) {
  if (!checksums) return getAlgorithm();
  const listed = entriesFor(item);
  return Checksums.strongest((listed.length ? listed : checksums.entries).map((entry) => entry.algorithm));
}

const resultFor = (item) => item.results[algorithmFor(item)];

// The pasted hash, if it can be compared with the chosen algorithm
function getExpected() {
  const expected = Checksums.parseHash(compareInput.value);
  return expected?.algorithm === getAlgorithm() ? expected.hash : null;
}

function statusOf(item) {
  if (item.error) return { state: 'error', text: 'Could not be read' };
  const result = resultFor(item);
  if (!result) {
    if (cancelled) return { state: '', text: 'Not checked' };
    return { state: '', text: item.percent === null ? 'Waiting' : `${item.percent}%` };
  }
  if (!checksums) {
    return result.hash === getExpected() ? { state: 'match', text: 'Match' } : { state: 'done', text: '' };
  }
  const algorithm = algorithmFor(item);
  const same = (entry) => entry.algorithm === algorithm && entry.hash === result.hash;
  const listed = entriesFor(item);
  if (listed.length) {
    return listed.some(same) ? { state: 'match', text: 'Match' } : { state: 'differ', text: 'No match' };
  }
  const renamed = checksums.entries.find(same);
  return renamed
    ? { state: 'match', text: `Match, listed as ${renamed.name}` }
    : { state: 'unlisted', text: 'Not listed' };
}

// The message after a hash was pasted; `subject` is "This file", for example.
function describePasted(hasMatch, subject, none) {
  const pasted = compareInput.value.trim();
  if (!pasted) return null;
  const expected = Checksums.parseHash(pasted);
  if (!expected) return { state: '', text: 'What you pasted is not a complete hash that can be checked here. Check that you copied all of it.' };
  if (expected.algorithm !== getAlgorithm()) {
    return { state: '', text: `The hash you pasted is ${expected.algorithm}. Choose ${expected.algorithm} to compare.` };
  }
  return hasMatch
    ? { state: 'match', text: `Match. ${subject} has the hash you were given.` }
    : { state: 'differ', text: `No match. ${none}` };
}

function describeSingle(hash, subject) {
  if (hash) {
    return describePasted(hash === getExpected(), `This ${subject}`, `This ${subject} does not have the hash you were given.`)
      || { state: '', text: `${getAlgorithm()} hash of this ${subject}` };
  }
  if (cancelled) return { state: '', text: 'Cancelled. Choose a file or an algorithm to start again.' };
  if (items[0]?.error) return { state: '', text: 'This file could not be read. It may have been moved or changed, or it may be a folder. Choose it again.' };
  if (textFailed) return { state: '', text: 'The hash could not be computed. Reload the page and try again.' };
  if (items.length) return { state: '', text: 'Reading the file…' };
  return {
    state: '',
    text: getExpected() ? 'Choose the file to check it against this hash.' : 'Choose files or type some text to see the hash.'
  };
}

function describeList() {
  if (!items.length) {
    return { state: '', text: `${checksums.name} lists ${plural(checksums.entries.length, 'file')}. Choose the files you want to check.` };
  }
  if (running) return { state: '', text: `Reading ${plural(items.length, 'file')}…` };
  if (cancelled) return { state: '', text: 'Cancelled. Not every file was read.' };

  const statuses = items.map(statusOf);
  const count = (state) => statuses.filter((status) => status.state === state).length;
  const unread = count('error') ? ` ${plural(count('error'), 'file')} could not be read.` : '';

  if (!checksums) {
    const match = items.find((item, i) => statuses[i].state === 'match');
    const pasted = describePasted(Boolean(match), match?.file.name, 'None of these files has the hash you were given.');
    // An unread file might have been the one, so do not call it a mismatch
    if (pasted?.state === 'differ' && unread) return { state: '', text: `No match so far.${unread}` };
    return pasted || { state: '', text: `${getAlgorithm()} hashes of ${plural(items.length - count('error'), 'file')}.${unread}` };
  }
  const total = items.length;
  if (count('match') === total) {
    return { state: 'match', text: total === 1 ? `Match. ${items[0].file.name} matches ${checksums.name}.` : `All ${total} files match ${checksums.name}.` };
  }
  const unlisted = count('unlisted') ? ` ${plural(count('unlisted'), 'file')} not in ${checksums.name}.` : '';
  if (count('differ')) {
    const which = count('differ') === 1
      ? items[statuses.findIndex((status) => status.state === 'differ')].file.name
      : `${count('differ')} of ${total} files`;
    return { state: 'differ', text: `No match for ${which}.${unlisted}${unread}` };
  }
  return { state: '', text: `${plural(count('match'), 'file')} checked and matching.${unlisted}${unread}` };
}

/* ---------- Drawing ---------- */

// Shows a hash in groups of 8, marking the groups that differ from `other`.
// The groups are spaced with CSS so that selected text copies without gaps.
function renderHash(target, hash, other = hash) {
  const groups = hash.match(/.{8}/g) || [];
  target.replaceChildren(...groups.map((group, i) => (
    element('span', group === other.slice(i * 8, i * 8 + 8) ? '' : 'off', group)
  )));
}

function renderRow(item) {
  const status = statusOf(item);
  const name = element('span', 'name', item.file.name);
  name.append(element('span', 'size muted', formatSize(item.file.size)));
  const remove = element('button', 'text-button', 'Remove');
  remove.type = 'button';
  remove.setAttribute('aria-label', `Remove ${item.file.name}`);
  remove.addEventListener('click', () => {
    items = items.filter((other) => other !== item);
    update();
    fileDropZone.focus();
  });
  item.row ||= element('li');
  item.row.replaceChildren(name, element('span', `state ${status.state}`, status.text),
    element('code', '', resultFor(item)?.hash || ''), remove);
  return item.row;
}

function renderList() {
  const names = new Set(items.map((item) => item.file.name));
  const missing = checksums
    ? [...new Set(checksums.entries.map((entry) => entry.name))].filter((name) => !names.has(name))
    : [];
  const size = items.reduce((sum, item) => sum + item.file.size, 0);
  $('listTitle').textContent = items.length ? `${plural(items.length, 'file')}, ${formatSize(size)}` : 'No files chosen yet';
  $('removeAllBtn').hidden = !items.length;
  $('fileList').replaceChildren(...items.map(renderRow));
  $('missing').hidden = !missing.length;
  $('missingTitle').textContent = `${plural(missing.length, 'listed file')} not checked`;
  $('missingList').replaceChildren(...missing.map((name) => {
    const row = element('li');
    row.append(element('span', 'name', name));
    return row;
  }));
}

function render() {
  const listMode = isListMode();
  const single = listMode ? null : items[0] ? resultFor(items[0]) : textResult;
  const hash = single?.hash || '';
  const verdict = listMode ? describeList() : describeSingle(hash, items.length ? 'file' : 'text');

  $('verdict').textContent = verdict.text;
  band.dataset.state = verdict.state;
  const expected = !listMode && verdict.state === 'differ' ? getExpected() : '';
  renderHash($('hashOutput'), hash, expected || hash);
  renderHash($('expectedOutput'), expected, hash);
  $('expectedRow').hidden = !expected;
  $('copyButton').hidden = !hash;
  $('elapsedTime').hidden = !hash;
  $('elapsedTime').textContent = hash ? `Finished in ${formatDuration(single.ms)}` : '';

  const canSave = !checksums && !running && items.some(resultFor);
  $('copyLinkBtn').hidden = !hash || !items.length;
  $('saveListBtn').hidden = !canSave;
  $('actions').hidden = $('copyLinkBtn').hidden && $('saveListBtn').hidden;

  $('fileRow').hidden = listMode || !items.length;
  if (items[0]) $('fileNameText').textContent = `${items[0].file.name} (${formatSize(items[0].file.size)})`;
  $('chooseLabel').textContent = listMode ? 'Add files' : 'Choose files';
  $('listSection').hidden = !listMode;
  if (listMode) renderList();

  algorithmField.disabled = checksums !== null;
  $('listSource').hidden = !checksums;
  $('listSourceName').textContent = checksums?.name || '';
  $('compareBox').hidden = checksums !== null;

  const used = checksums ? checksums.entries.map((entry) => entry.algorithm) : [getAlgorithm()];
  const weak = WEAK.find((algorithm) => used.includes(algorithm) && (!checksums || Checksums.strongest(used) === algorithm));
  $('weakNote').hidden = !weak;
  $('weakNote').textContent = weak ? `${weak} catches damaged files, but not deliberate tampering. Use SHA-256 if you were given one.` : '';
}

function updateProgress(done, total) {
  const percent = total ? Math.floor((done / total) * 100) : 0;
  $('progressBar').value = percent;
  $('progressText').textContent = `${percent}% of ${formatSize(total)}`;
}

function stop() {
  currentJob++;
  running = false;
  clearTimeout(progressTimer);
  progressPanel.hidden = true;
}

/* ---------- Hashing ---------- */

// Brings the page up to date after any change to the input or the algorithm.
async function update() {
  stop();
  const job = currentJob;
  const isCurrent = () => job === currentJob;
  cancelled = false;
  textFailed = false;

  if (checksums && items.length !== 1) setAlgorithm(Checksums.strongest(checksums.entries.map((entry) => entry.algorithm)));
  else if (checksums) setAlgorithm(algorithmFor(items[0]));
  for (const item of items) {
    item.error = false;
    item.percent = null;
  }

  if (!items.length && !checksums) {
    const text = textInput.value;
    const algorithm = getAlgorithm();
    if (!text) {
      textResult = null;
    } else {
      const start = performance.now();
      let result = null;
      try {
        result = { hash: await HashNow.hashText(text, algorithm) };
        result.ms = performance.now() - start;
      } catch (err) {
        console.error('Hash computation failed:', err);
      }
      if (!isCurrent()) return;
      textResult = result;
      textFailed = !result;
    }
    render();
    return;
  }

  textResult = null;
  const todo = items.filter((item) => !resultFor(item));
  if (!todo.length) {
    render();
    return;
  }

  running = true;
  render();
  const total = todo.reduce((sum, item) => sum + item.file.size, 0);
  let before = 0;
  updateProgress(0, total);
  progressTimer = setTimeout(() => { progressPanel.hidden = false; }, PROGRESS_DELAY_MS);

  for (const item of todo) {
    const algorithm = algorithmFor(item);
    const start = performance.now();
    try {
      const hash = await HashNow.hashBlob(item.file, algorithm, (done) => {
        if (!isCurrent()) return false;
        updateProgress(before + done, total);
        const percent = Math.floor((done / item.file.size) * 100);
        if (isListMode() && percent !== item.percent) {
          item.percent = percent;
          renderRow(item);
        }
      });
      if (!isCurrent()) return;
      item.results[algorithm] = { hash, ms: performance.now() - start };
    } catch (err) {
      if (!isCurrent()) return;
      console.error('Hash computation failed:', err);
      item.error = true;
    }
    before += item.file.size;
    if (isListMode()) renderRow(item);
  }
  stop();
  render();
}

/* ---------- Input ---------- */

async function addFiles(files) {
  const added = [];
  const lists = [];
  for (const file of files) {
    if (Checksums.isUnsupportedList(file.name)) {
      showToast(`${file.name} uses an algorithm that can't be checked here.`);
      continue;
    }
    let entries = [];
    if (Checksums.isListName(file.name) && file.size <= MAX_LIST_SIZE) {
      try {
        entries = Checksums.parseList(Checksums.decode(await file.arrayBuffer()), file.name);
      } catch { /* Shown as a file that could not be read */ }
    }
    if (entries.length) lists.push({ name: file.name, entries });
    else added.push({ file, results: {}, error: false, percent: null });
  }
  if (!added.length && !lists.length) return;

  if (lists.length) {
    checksums = {
      name: lists.length === 1 ? lists[0].name : 'the checksum files',
      entries: lists.flatMap((list) => list.entries)
    };
  }
  // A lone file replaces the previous one. In a list, files are added, and a
  // file with the same name takes the place of the old one.
  if (isListMode()) {
    const names = new Set(added.map((item) => item.file.name));
    items = [...items.filter((item) => !names.has(item.file.name)), ...added];
  } else {
    items = added;
  }
  textInput.value = '';
  update();
}

function loadPastedList(text) {
  const entries = Checksums.parseList(text);
  if (entries.length < 2) return false;
  checksums = { name: 'the pasted list', entries };
  textInput.value = '';
  compareInput.value = '';
  update();
  return true;
}

function forgetLink() {
  $('linkNote').hidden = true;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

// Opens links such as #sha256=<hash>. The part after # never leaves the browser.
function openLink() {
  const match = /^#(sha256|sha512|sha1|md5)=([0-9a-f]+)$/i.exec(location.hash);
  const expected = match && Checksums.parseHash(match[2]);
  if (!expected || LINK_KEYS[expected.algorithm] !== match[1].toLowerCase()) return;
  checksums = null;
  compareInput.value = expected.hash;
  setAlgorithm(expected.algorithm);
  $('linkNote').hidden = false;
}

algorithmField.addEventListener('change', update);

textInput.addEventListener('input', () => {
  items = [];
  checksums = null;
  update();
});

compareInput.addEventListener('input', () => {
  forgetLink();
  const expected = Checksums.parseHash(compareInput.value);
  if (expected && expected.algorithm !== getAlgorithm()) {
    setAlgorithm(expected.algorithm);
    update();
  } else {
    render();
  }
});

// A one-line field would join the lines of a pasted checksum file
compareInput.addEventListener('paste', (event) => {
  if (loadPastedList(event.clipboardData.getData('text'))) {
    event.preventDefault();
    forgetLink();
  }
});

fileDropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const files = [...fileInput.files];
  fileInput.value = ''; // Lets the same file be picked again
  addFiles(files);
});

// Files can be dropped anywhere: a near miss would otherwise make the browser
// leave the page and open the file.
const hasFiles = (event) => event.dataTransfer?.types.includes('Files');

window.addEventListener('dragover', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  fileDropZone.classList.add('dragover');
});
window.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) fileDropZone.classList.remove('dragover');
});
window.addEventListener('drop', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  fileDropZone.classList.remove('dragover');
  addFiles([...event.dataTransfer.files]);
});

for (const id of ['clearFileBtn', 'removeAllBtn']) {
  $(id).addEventListener('click', () => {
    items = [];
    update();
    fileDropZone.focus();
  });
}

$('removeListBtn').addEventListener('click', () => {
  checksums = null;
  update();
  compareInput.focus();
});

$('cancelBtn').addEventListener('click', () => {
  stop();
  cancelled = true;
  render();
});

$('resetBtn').addEventListener('click', () => {
  items = [];
  checksums = null;
  textInput.value = '';
  compareInput.value = '';
  forgetLink();
  update();
});

$('copyButton').addEventListener('click', () => copy($('hashOutput').textContent, 'Hash copied'));

$('copyLinkBtn').addEventListener('click', () => {
  const page = document.querySelector('link[rel="canonical"]').href;
  copy(`${page}#${LINK_KEYS[getAlgorithm()]}=${resultFor(items[0]).hash}`, 'Check link copied');
});

$('saveListBtn').addEventListener('click', () => {
  const files = items.filter(resultFor).map((item) => ({ name: item.file.name, hash: resultFor(item).hash }));
  const url = URL.createObjectURL(new Blob([Checksums.formatList(files)], { type: 'application/octet-stream' }));
  const link = element('a');
  link.href = url;
  link.download = `${LINK_KEYS[getAlgorithm()].toUpperCase()}SUMS`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
});

window.addEventListener('hashchange', () => {
  openLink();
  update();
});

$('year').textContent = new Date().getFullYear();
openLink();
update(); // Browsers may restore typed text after a reload

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch((err) => {
    console.warn('Offline support unavailable:', err);
  });
}
