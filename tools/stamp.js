// Puts a version made from the content on every CSS and JS link of the site.
// Caches (Cloudflare, browsers) can then never pair a new page with old files.
//   node tools/stamp.js          update the pages and docs/sw.js
//   node tools/stamp.js --check  only report whether they are up to date
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const docs = path.join(__dirname, '..', 'docs');
const read = (file) => fs.readFileSync(path.join(docs, file), 'utf8');
// Git may check files out with Windows line endings; ignore that difference
const version = (text) => crypto.createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex').slice(0, 10);

const link = /(["'])((?:\.\.\/)?)((?:css|js)\/[^"'?]+)(?:\?v=\w+)?\1/g;
const stamp = (text) => text.replace(link, (_, quote, up, file) => `${quote}${up}${file}?v=${version(read(file))}${quote}`);

const page = stamp(read('index.html'));
const guide = stamp(read('guide/index.html'));
// A new cache name for every release, so old versions are cleaned up
const worker = stamp(read('sw.js')).replace(/\$\{PREFIX\}\w+/, '${PREFIX}VERSION');
const results = {
  'index.html': page,
  'guide/index.html': guide,
  'sw.js': worker.replace('${PREFIX}VERSION', `\${PREFIX}${version(page + guide + worker)}`)
};

const outdated = Object.keys(results).filter((file) => results[file] !== read(file));
if (process.argv.includes('--check')) {
  if (outdated.length) {
    console.error(`Outdated: ${outdated.join(', ')}. Run: node tools/stamp.js`);
    process.exitCode = 1;
  }
} else {
  for (const file of outdated) fs.writeFileSync(path.join(docs, file), results[file]);
  console.log(outdated.length ? `Updated ${outdated.join(', ')}` : 'Already up to date');
}
