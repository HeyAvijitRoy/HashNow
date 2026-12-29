const $ = (id) => document.getElementById(id);

const textInput = $('textInput');
const fileInput = $('fileInput');
const fileDropZone = $('fileDropZone');
const fileRow = $('fileRow');
const fileNameText = $('fileNameText');
const algorithmOptions = document.querySelectorAll('input[name="algorithm"]');
const weakNote = $('weakNote');
const band = $('band');
const verdict = $('verdict');
const hashOutput = $('hashOutput');
const expectedRow = $('expectedRow');
const expectedOutput = $('expectedOutput');
const copyButton = $('copyButton');
const elapsedTime = $('elapsedTime');
const progressPanel = $('progressPanel');
const progressBar = $('progressBar');
const progressText = $('progressText');
const compareInput = $('compareInput');
const toast = $('toast');

const PROGRESS_DELAY_MS = 200;

let currentFile = null;
let currentHash = '';
let message = ''; // Shown in place of a verdict while there is no hash
// Every new job gets a new number. A job whose number is out of date must not
// touch the page: its input or algorithm is no longer what the user sees.
let currentJob = 0;
let progressTimer;
let toastTimer;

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
  toastTimer = setTimeout(() => toast.classList.remove('show-toast'), 2000);
}

const getAlgorithm = () => [...algorithmOptions].find((option) => option.checked).value;

function setAlgorithm(algorithm) {
  for (const option of algorithmOptions) option.checked = option.value === algorithm;
}

// Shows a hash in groups of 8, marking the groups that differ from `other`.
// The groups are spaced with CSS so that selected text copies without gaps.
function renderHash(element, hash, other = hash) {
  const groups = hash.match(/.{8}/g) || [];
  element.replaceChildren(...groups.map((group, i) => {
    const span = document.createElement('span');
    span.textContent = group;
    if (group !== other.slice(i * 8, i * 8 + 8)) span.className = 'off';
    return span;
  }));
}

function setResult(hash, status) {
  currentHash = hash;
  message = hash ? '' : status;
  copyButton.hidden = !hash;
  elapsedTime.hidden = !hash;
  elapsedTime.textContent = hash ? status : '';
  showVerdict();
}

function showVerdict() {
  const algorithm = getAlgorithm();
  const pasted = compareInput.value.trim();
  const expected = HashNow.parseHash(pasted);
  const subject = currentFile ? 'file' : 'text';
  const comparable = currentHash && expected?.algorithm === algorithm;
  const matches = comparable && expected.hash === currentHash;
  const differs = comparable && !matches;

  let text;
  if (!currentHash) text = message;
  else if (matches) text = `Match. This ${subject} has the hash you were given.`;
  else if (differs) text = `No match. This ${subject} does not have the hash you were given.`;
  else if (expected) text = `The hash you pasted is ${expected.algorithm}. Choose ${expected.algorithm} to compare.`;
  else if (pasted) text = 'What you pasted is not a complete hash. Check that you copied all of it.';
  else text = `${algorithm} hash of this ${subject}`;

  verdict.textContent = text;
  band.dataset.state = matches ? 'match' : differs ? 'differ' : '';
  renderHash(hashOutput, currentHash, differs ? expected.hash : currentHash);
  renderHash(expectedOutput, differs ? expected.hash : '', currentHash);
  expectedRow.hidden = !differs;
}

function hideProgress() {
  clearTimeout(progressTimer);
  progressPanel.hidden = true;
}

function updateProgress(done, total) {
  const percent = total ? Math.floor((done / total) * 100) : 0;
  progressBar.value = percent;
  progressText.textContent = `${percent}% of ${formatSize(total)}`;
}

async function updateHash() {
  const job = ++currentJob;
  const isCurrent = () => job === currentJob;
  const algorithm = getAlgorithm();
  const file = currentFile;
  const text = textInput.value;

  hideProgress();
  fileRow.hidden = !file;
  weakNote.hidden = algorithm === 'SHA-256' || algorithm === 'SHA-512';
  weakNote.textContent = `${algorithm} catches damaged files, but not deliberate tampering. Use SHA-256 if you were given one.`;

  if (!file && !text) {
    setResult('', 'Choose a file or type some text to see its hash.');
    return;
  }

  const start = performance.now();
  try {
    let hash;
    if (file) {
      fileNameText.textContent = `${file.name} (${formatSize(file.size)})`;
      setResult('', 'Reading the file…');
      updateProgress(0, file.size);
      progressTimer = setTimeout(() => { progressPanel.hidden = false; }, PROGRESS_DELAY_MS);
      hash = await HashNow.hashBlob(file, algorithm, (done) => {
        if (!isCurrent()) return false;
        updateProgress(done, file.size);
      });
    } else {
      hash = await HashNow.hashText(text, algorithm);
    }
    if (!isCurrent()) return;
    hideProgress();
    setResult(hash, `Finished in ${formatDuration(performance.now() - start)}`);
  } catch (err) {
    console.error('Hash computation failed:', err);
    if (!isCurrent()) return;
    hideProgress();
    setResult('', file
      ? 'This file could not be read. It may have been moved or changed, or it may be a folder. Choose it again.'
      : 'The hash could not be computed. Reload the page and try again.');
  }
}

function selectFile(file) {
  currentFile = file;
  textInput.value = '';
  updateHash();
}

$('algorithm').addEventListener('change', updateHash);

compareInput.addEventListener('input', () => {
  const expected = HashNow.parseHash(compareInput.value);
  if (expected && expected.algorithm !== getAlgorithm()) {
    setAlgorithm(expected.algorithm);
    updateHash();
  } else {
    showVerdict();
  }
});

textInput.addEventListener('input', () => {
  currentFile = null;
  updateHash();
});

fileDropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  fileInput.value = ''; // Lets the same file be picked again
  if (file) selectFile(file);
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
  if (event.dataTransfer.files.length > 0) selectFile(event.dataTransfer.files[0]);
});

$('clearFileBtn').addEventListener('click', () => {
  currentFile = null;
  updateHash();
});

$('cancelBtn').addEventListener('click', () => {
  currentJob++;
  hideProgress();
  setResult('', 'Cancelled. Choose a file or an algorithm to start again.');
});

$('resetBtn').addEventListener('click', () => {
  currentFile = null;
  textInput.value = '';
  compareInput.value = '';
  updateHash();
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentHash);
    showToast('Hash copied');
  } catch {
    showToast('The browser blocked copying. Select the hash and copy it yourself.');
  }
});

$('year').textContent = new Date().getFullYear();
updateHash(); // Browsers may restore typed text after a reload

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch((err) => {
    console.warn('Offline support unavailable:', err);
  });
}
