// Bundles the ES modules from src/ into the single classic script app.js,
// so index.html keeps working when opened directly from disk (file://).
import fs from 'node:fs';
import * as esbuild from 'esbuild';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const isWatch = process.argv.includes('--watch');

const options = {
  entryPoints: ['src/main.js'],
  outfile: 'app.js',
  bundle: true,
  format: 'iife',
  charset: 'utf8',
  logLevel: 'info',
  minify: !isWatch,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '1.0.0'),
  },
  ...(isWatch ? { sourcemap: 'inline' } : {}),
  banner: {
    js: '// GENERATED FILE — do not edit. Edit the modules in src/ and run `npm run build:js`.\n"use strict";',
  },
};

if (isWatch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
