import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

const fontFiles = fs
  .readdirSync(path.join(rootDir, 'vendor', 'fonts'))
  .filter((f) => f.endsWith('.woff2'))
  .sort()
  .map((f) => `vendor/fonts/${f}`);

const iconFiles = fs
  .readdirSync(path.join(rootDir, 'icons'))
  .filter((f) => f.endsWith('.png'))
  .sort()
  .map((f) => `icons/${f}`);

const precacheUrls = [
  './',
  ...[
    'index.html',
    'app.js',
    'styles.css',
    'favicon.svg',
    'manifest.webmanifest',
    'vendor/tailwind.css',
    'vendor/fonts.css',
    ...fontFiles,
    ...iconFiles,
  ].sort(),
];

const hash = crypto.createHash('sha256');
for (const entry of precacheUrls) {
  if (entry === './') continue;
  hash.update(entry);
  hash.update(fs.readFileSync(path.join(rootDir, entry)));
}
const version = hash.digest('hex').slice(0, 12);

const template = fs.readFileSync(path.join(rootDir, 'src', 'sw.template.js'), 'utf8');
const output =
  `// GENERATED FILE — do not edit. Edit src/sw.template.js and run \`npm run build:sw\`.\n` +
  template
    .replace("'__CACHE_VERSION__'", JSON.stringify(version))
    .replace('__PRECACHE_URLS__', JSON.stringify(precacheUrls, null, 2));

fs.writeFileSync(path.join(rootDir, 'sw.js'), output, 'utf8');
console.log(`sw.js built (version ${version}, ${precacheUrls.length} precached URLs)`);
