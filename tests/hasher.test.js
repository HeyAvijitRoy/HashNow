// Checks the site's hashing code against Node's own crypto module.
// Run from the repo root (Node 20+, nothing to install): node --test tests/hasher.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const js = path.join(__dirname, '..', 'docs', 'js');
for (const file of ['hash-wasm/md5.umd.min.js', 'hash-wasm/sha1.umd.min.js',
  'hash-wasm/sha256.umd.min.js', 'hash-wasm/sha512.umd.min.js', 'hasher.js', 'checksums.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(js, file), 'utf8'), { filename: file });
}
const { CHUNK_SIZE, hashText, hashBlob } = vm.runInThisContext('HashNow');
const { parseHash, parseList, formatList, decode, isListName, isUnsupportedList } = vm.runInThisContext('Checksums');

const algorithms = { 'SHA-256': 'sha256', 'SHA-512': 'sha512', 'SHA-1': 'sha1', 'MD5': 'md5' };

for (const [name, nodeName] of Object.entries(algorithms)) {
  const expected = (data) => crypto.createHash(nodeName).update(data).digest('hex');

  test(`${name}: text`, async () => {
    for (const text of ['abc', 'line\nbreak', 'আভিজিৎ 🔐']) {
      assert.equal(await hashText(text, name), expected(text));
    }
  });

  test(`${name}: files around the chunk boundary`, async () => {
    for (const size of [0, 1, CHUNK_SIZE - 1, CHUNK_SIZE, CHUNK_SIZE + 1, CHUNK_SIZE * 2 + 7]) {
      const data = crypto.randomBytes(size);
      assert.equal(await hashBlob(new Blob([data]), name), expected(data), `size ${size}`);
    }
  });
}

test('stops when onProgress returns false', async () => {
  let calls = 0;
  const blob = new Blob([Buffer.alloc(CHUNK_SIZE * 3)]);
  assert.equal(await hashBlob(blob, 'MD5', () => { calls++; return false; }), null);
  assert.equal(calls, 1);
});

test('finds the hash in pasted text', () => {
  const md5 = 'd41d8cd98f00b204e9800998ecf8427e';
  const sha256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const cases = {
    [md5]: [md5, 'MD5'],
    [`  ${sha256.toUpperCase()}\n`]: [sha256, 'SHA-256'],
    [`${sha256}  setup.exe`]: [sha256, 'SHA-256'],
    [`${sha256} *setup.exe`]: [sha256, 'SHA-256'],
    [`SHA256 (setup.exe) = ${sha256}`]: [sha256, 'SHA-256'],
    [`sha256:${sha256}`]: [sha256, 'SHA-256']
  };
  for (const [text, [hash, algorithm]] of Object.entries(cases)) {
    assert.deepEqual({ ...parseHash(text) }, { hash, algorithm });
  }
  for (const text of ['', 'hello', sha256.slice(1), `${sha256}0`, `${sha256}g`]) {
    assert.equal(parseHash(text), null);
  }
});

test('rejects tagged hashes of unsupported algorithms', () => {
  assert.equal(parseHash(`SHA3-256 (setup.exe) = ${'a'.repeat(64)}`), null);
  assert.equal(parseHash(`BLAKE2b (setup.exe) = ${'a'.repeat(128)}`), null);
});

test('reads checksum files', () => {
  const a = 'a'.repeat(64);
  const b = 'b'.repeat(32);
  const list = (text, name) => parseList(text, name).map((entry) => ({ ...entry }));
  const entry = (name, hash = a, algorithm = 'SHA-256') => ({ name, hash, algorithm });

  assert.deepEqual(list(`# comment\r\n${a}  one.iso\r\n${b} *two words.iso\r\n\r\n`),
    [entry('one.iso'), entry('two words.iso', b, 'MD5')]);
  assert.deepEqual(list(`${a}  ./dist/one.iso`), [entry('one.iso')]);
  assert.deepEqual(list(`SHA256 (one (1).iso) = ${a.toUpperCase()}\nSHA3-256 (one.iso) = ${a}`), [entry('one (1).iso')]);
  assert.deepEqual(list(`${a}\n`, 'one.iso.sha256'), [entry('one.iso')]);
  assert.deepEqual(list(`${a}\n`, 'SHA256SUMS'), []);
  assert.deepEqual(list('just some text'), []);
});

test('written checksum files read back the same', () => {
  const files = [
    { name: 'plain.iso', hash: 'a'.repeat(64) },
    { name: 'আভিজিৎ file.txt', hash: 'b'.repeat(64) },
    { name: 'back\\slash\nline', hash: 'c'.repeat(64) }
  ];
  assert.deepEqual(parseList(formatList(files)).map(({ name, hash }) => ({ name, hash })), files);
});

test('decodes UTF-8 and the UTF-16 that PowerShell writes', () => {
  const buffer = (bytes) => new Uint8Array(bytes).buffer;
  assert.equal(decode(buffer(Buffer.from('\ufeffabc', 'utf16le'))), 'abc');
  assert.equal(decode(buffer(Buffer.from('\ufeffabc', 'utf8'))), 'abc');
});

test('recognises checksum file names', () => {
  for (const name of ['SHA256SUMS', 'sha256sum.txt', 'MD5SUMS', 'app_checksums.txt', 'a.iso.sha256', 'a.md5']) {
    assert.ok(isListName(name) && !isUnsupportedList(name), name);
  }
  for (const name of ['summary.txt', 'setup.exe', 'sumatra.zip']) assert.ok(!isListName(name), name);
  for (const name of ['B3SUMS', 'b2sums.txt', 'a.iso.b3']) assert.ok(isUnsupportedList(name), name);
});

const root = path.join(__dirname, '..');
const page = (file) => fs.readFileSync(path.join(root, 'docs', file), 'utf8').replaceAll('\r\n', '\n');

for (const tool of ['stamp.js', 'llms.js']) {
  test(`generated content is up to date (fix: node tools/${tool})`, () => {
    const { status, stderr } = require('node:child_process')
      .spawnSync(process.execPath, [path.join(root, 'tools', tool), '--check'], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
  });
}

test('structured data is valid and says the same as the pages', () => {
  for (const file of ['index.html', 'guide/index.html']) {
    const html = page(file);
    const json = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)[1];
    const graph = JSON.parse(json)['@graph'];
    const canonical = /rel="canonical" href="([^"]+)"/.exec(html)[1];
    assert.equal(graph.find((node) => node['@type'] === 'WebPage').url, canonical);
    assert.ok(page('sitemap.xml').includes(`<loc>${canonical}</loc>`));

    const ids = new Set(graph.map((node) => node['@id']));
    for (const [, id] of json.matchAll(/\{\s*"@id": "([^"]+)"\s*\}/g)) assert.ok(ids.has(id), `${file}: ${id}`);

    const questions = graph.find((node) => node['@type'] === 'FAQPage')?.mainEntity || [];
    for (const { name, acceptedAnswer } of questions) {
      assert.ok(html.includes(`<h3>${name}</h3>\n          <p>${acceptedAnswer.text}</p>`), name);
    }
  }
});

test('download links point to the current version of the app', () => {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'app', 'package.json'), 'utf8'));
  for (const file of ['README.md', 'docs/index.html']) {
    const links = [...fs.readFileSync(path.join(root, file), 'utf8').matchAll(/releases\/download\/v([\d.]+)\/HashNow-(?:Setup|Portable)-([\d.]+)\.exe/g)];
    assert.ok(links.length >= 2, file);
    for (const link of links) assert.deepEqual([link[1], link[2]], [version, version], file);
  }
});

test('the site can still be adapted for the Windows app', () => {
  const { status, stderr } = require('node:child_process')
    .spawnSync(process.execPath, [path.join(root, 'app', 'build', 'prepare.js')], { encoding: 'utf8' });
  assert.equal(status, 0, stderr);
});
