import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'app.js',
      'sw.js',
      'extension/**',
      'vendor/**',
      'node_modules/**',
      'coverage/**',
      'dist/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.browser,
        chrome: 'readonly',
        __APP_VERSION__: 'readonly',
      },
    },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.mjs'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ['workers/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.serviceworker,
      },
    },
  },
  {
    files: ['src/sw.template.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.serviceworker,
        __PRECACHE_URLS__: 'readonly',
      },
    },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
];
