// Stages the minimal runtime assets for the Brave/Chrome Manifest V3 extension
// inside extension/ without copying node_modules or dev tooling.
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const extDir = path.resolve(rootDir, 'extension');

const pkgPath = path.join(rootDir, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

// Keep the existing extension/ directory inode intact so Brave keeps it attached across rebuilds.
fs.mkdirSync(extDir, { recursive: true });

const manifest = {
  manifest_version: 3,
  name: 'FocusHub — New Tab Dashboard',
  version: pkg.version || '1.0.0',
  description:
    'Customizable Glassmorphism productivity dashboard and start page with workspaces, widgets, and live MSN Weather.',
  icons: {
    16: 'icons/icon-16.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  chrome_url_overrides: {
    newtab: 'index.html',
  },
  permissions: ['storage'],
  host_permissions: ['https://api.msn.com/*'],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'",
  },
};

fs.writeFileSync(
  path.join(extDir, 'manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
  'utf8'
);

const filesToCopy = ['index.html', 'app.js', 'styles.css', 'favicon.svg'];
for (const file of filesToCopy) {
  fs.cpSync(path.join(rootDir, file), path.join(extDir, file), { force: true });
}

const dirsToCopy = ['icons', 'vendor'];
for (const dir of dirsToCopy) {
  fs.cpSync(path.join(rootDir, dir), path.join(extDir, dir), {
    recursive: true,
    force: true,
  });
}

console.log('extension/ built for Brave / Chrome (Load unpacked)');
