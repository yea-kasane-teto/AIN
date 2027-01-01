// Build a separate Pages artifact. All references to a module, including
// preload and dynamic import, must resolve to the same URL within one release.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const version = process.env.GITHUB_SHA;
assert.match(version || '', /^[a-f0-9]{40}$/);
const out = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || require('node:os').tmpdir(), 'ain-pages-'));

function prepare(file) {
  const source = path.join(root, file);
  const target = path.join(out, file);
  if (fs.statSync(source).isDirectory()) {
    fs.mkdirSync(target);
    for (const child of fs.readdirSync(source)) prepare(path.join(file, child));
    return;
  }
  if (!/\.(html|css|js)$/.test(file)) return fs.copyFileSync(source, target);

  // Leave page links, fragments, and external URLs alone. A relative import
  // does not inherit the query string of its parent module or stylesheet.
  const text = fs.readFileSync(source, 'utf8').replace(
    /(["'])(\.{1,2}\/|\/AIN\/)([^"'?#\s]+\.(?:js|css|woff2))(?:\?v=[\w.-]+)?\1/g,
    (_, quote, prefix, name) => {
      const base = prefix === '/AIN/' ? root : path.resolve(path.dirname(source), prefix);
      assert.ok(fs.existsSync(path.join(base, name)), `${file}: missing ${name}`);
      return `${quote}${prefix}${name}?v=${version}${quote}`;
    },
  );
  fs.writeFileSync(target, text);
}

for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) prepare(file);
prepare('src');
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `path=${out}\n`);
console.log(out);
