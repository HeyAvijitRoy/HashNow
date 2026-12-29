// Copies the website from docs/ into app/site and adapts it for the desktop:
// no analytics, no search metadata, and texts that are true of the app.
// Fails if something it has to change is no longer there.
const fs = require('node:fs');
const path = require('node:path');

const app = path.join(__dirname, '..');
const docs = path.join(app, '..', 'docs');
const site = path.join(app, 'site');
const WEB_ONLY = new Set(['sw.js', 'sitemap.xml', 'site.webmanifest', 'llms.txt', 'llms-full.txt', 'analytics.js', 'share.png']);

fs.rmSync(site, { recursive: true, force: true });
fs.cpSync(docs, site, { recursive: true, filter: (file) => !WEB_ONLY.has(path.basename(file)) });
fs.copyFileSync(path.join(app, 'desktop.js'), path.join(site, 'js', 'desktop.js'));

function adapt(file, changes) {
  const target = path.join(site, file);
  let html = fs.readFileSync(target, 'utf8').replaceAll('\r\n', '\n');
  for (const [pattern, replacement] of changes) {
    if (!html.match(pattern)) throw new Error(`${file}: nothing matches ${pattern}`);
    html = html.replace(pattern, replacement);
  }
  if (/google|analytics|ld\+json/i.test(html)) throw new Error(`${file}: website-only content is left`);
  fs.writeFileSync(target, html);
}

const common = [
  [/ *<!-- The browser itself blocks[^\n]*\n/, ''],
  [/content="default-src 'self';[^"]*"/, `content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'"`],
  [/ *<script type="application\/ld\+json">.*?<\/script>\n/s, ''],
  [/ *<script src="[^"]*analytics\.js[^\n]*\n/, ''],
  [/ *<link rel="(?:manifest|alternate)"[^\n]*\n/g, '']
];

adapt('index.html', [
  ...common,
  [/<title>.*?<\/title>/, '<title>HashNow</title>'],
  // The window has less room than a web page, and the app needs no introduction
  [/<div class="intro">.*?<\/div>/s, '<h1 class="visually-hidden">HashNow</h1>'],
  [/ *<section id="windows">.*?<\/section>\n/s, ''],
  [/Your browser reads the files and computes the hashes on your own device\. This website .*?<\/p>/,
    'HashNow reads the files and computes the hashes on your own computer. The page you see here cannot connect to the internet. Only the updater can, to get new versions of HashNow from GitHub.</p>'],
  [/Yes\. After your first visit .*?<\/p>/, 'Yes. The app needs the internet only to update itself.</p>'],
  [/<\/body>/, '  <script src="js/desktop.js"></script>\n</body>']
]);
adapt('guide/index.html', [
  ...common,
  [/<title>.*?<\/title>/, '<title>HashNow: How to verify a checksum</title>']
]);
console.log('Copied the site to app/site');
