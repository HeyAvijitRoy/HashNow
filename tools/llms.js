// Writes docs/llms-full.txt: docs/llms.txt followed by the text of the pages.
//   node tools/llms.js          update the file
//   node tools/llms.js --check  only report whether it is up to date
const fs = require('node:fs');
const path = require('node:path');

const docs = path.join(__dirname, '..', 'docs');
const read = (file) => fs.readFileSync(path.join(docs, file), 'utf8').replaceAll('\r\n', '\n');

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" };
const clean = (html) => html
  .replace(/<code>(.*?)<\/code>/g, '`$1`')
  .replace(/<[^>]+>/g, '')
  .replace(/&([#\w]+);/g, (all, name) => ENTITIES[name] ?? all)
  .replace(/\s+/g, ' ')
  .trim();

// Handles the plain tags the help and guide texts are made of
function toText(html) {
  const lines = [];
  for (const [, tag, body] of html.matchAll(/<(h1|h2|h3|p|li|dt|dd|pre)\b[^>]*>(.*?)<\/\1>/gs)) {
    const text = clean(body);
    if (tag === 'h1') lines.push(`## ${text}`);
    else if (tag === 'h2') lines.push(`### ${text}`);
    else if (tag === 'h3' || tag === 'dt') lines.push(`#### ${text}`);
    else if (tag === 'li') lines.push(`- ${text}`);
    else if (tag === 'pre') lines.push(`    ${text.replaceAll('`', '')}`);
    else lines.push(text);
  }
  return lines.join('\n\n').replace(/^(- .*)\n\n(?=- )/gm, '$1\n');
}

function between(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`Not found: ${start}`);
  return text.slice(from, to);
}

const summary = between(read('llms.txt'), '# HashNow', '## Optional').trim();
const help = toText(between(read('index.html'), '<div class="help">', '</main>'));
const guide = toText(between(read('guide/index.html'), '<main', '</main>'));
const result = `${summary}\n\n## Help on the HashNow page\n\n${help}\n\n${guide}\n`;

const target = path.join(docs, 'llms-full.txt');
const current = fs.existsSync(target) ? read('llms-full.txt') : '';
if (process.argv.includes('--check')) {
  if (current !== result) {
    console.error('Outdated: llms-full.txt. Run: node tools/llms.js');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(target, result);
  console.log(current === result ? 'Already up to date' : 'Updated llms-full.txt');
}
