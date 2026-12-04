import fs from 'node:fs';
import path from 'node:path';
import { createZipBuffer } from './zip-utils.mjs';

const rootDir = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = String(pkg.version || '');

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`Invalid package.json version: "${version}"`);
}

const extDir = path.join(rootDir, 'extension');
if (!fs.existsSync(extDir)) {
  throw new Error('extension/ directory is missing. Run `npm run build` first.');
}

function collectFiles(dir, baseDir) {
  const entries = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      entries.push(...collectFiles(fullPath, baseDir));
    } else if (stat.isFile()) {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      entries.push({ name: relPath, data: fs.readFileSync(fullPath) });
    }
  }
  return entries;
}

const files = collectFiles(extDir, extDir);
const zipBuffer = createZipBuffer(files);

const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const outFile = path.join(distDir, `focushub-extension-v${version}.zip`);
fs.writeFileSync(outFile, zipBuffer);

console.log(
  `Packaged ${files.length} files into dist/focushub-extension-v${version}.zip (${zipBuffer.length} bytes)`
);
