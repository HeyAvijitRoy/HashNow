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
  'hash-wasm/sha256.umd.min.js', 'hash-wasm/sha512.umd.min.js', 'hasher.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(js, file), 'utf8'), { filename: file });
}
const { CHUNK_SIZE, hashText, hashBlob, parseHash } = vm.runInThisContext('HashNow');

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

test('CSS and JS links carry the current version (fix: node tools/stamp.js)', () => {
  const stamp = path.join(__dirname, '..', 'tools', 'stamp.js');
  const { status, stderr } = require('node:child_process').spawnSync(process.execPath, [stamp, '--check'], { encoding: 'utf8' });
  assert.equal(status, 0, stderr);
});
