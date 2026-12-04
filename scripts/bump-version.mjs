import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function computeNextVersion(current, arg) {
  const match = String(current || '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(`Invalid current version: "${current}"`);
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);

  if (arg === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (arg === 'minor') return `${major}.${minor + 1}.0`;
  if (arg === 'major') return `${major + 1}.0.0`;
  if (/^\d+\.\d+\.\d+$/.test(String(arg || ''))) return String(arg);

  throw new Error(`Invalid bump target "${arg}". Use patch, minor, major, or X.Y.Z.`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const args = process.argv.slice(2);
  const noBuild = args.includes('--no-build');
  const bumpArg = args.find((a) => !a.startsWith('-')) || 'patch';

  const rootDir = process.cwd();
  const pkgPath = path.join(rootDir, 'package.json');
  const lockPath = path.join(rootDir, 'package-lock.json');

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const nextVersion = computeNextVersion(pkg.version, bumpArg);
  pkg.version = nextVersion;
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

  if (fs.existsSync(lockPath)) {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    lock.version = nextVersion;
    if (lock.packages && lock.packages['']) {
      lock.packages[''].version = nextVersion;
    }
    fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8');
  }

  console.log(`Version bumped to v${nextVersion}`);

  if (noBuild) {
    console.log('Run `npm run build` to update extension/manifest.json and app.js.');
  } else {
    execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
  }
}
