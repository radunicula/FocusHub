# FocusHub 🎯

**FocusHub** is a customizable productivity dashboard and start page (Dashboard / New Tab), designed with a modern Glassmorphism aesthetic, fully offline functionality, and advanced workspace organization.

---

## ✨ Key Features

- 🗂️ **Workspaces**: Quickly switch between separate workspaces (e.g., *Main*, *Work & Dev*) or add new workspaces with custom names.
- 🔗 **Ultra-compact quick links**:
  - Organize links into collapsible subgroups.
  - Choose compact vertical list or grid view.
  - **Drag & Drop** to reorder and move links between subgroups and panels.
  - Quickly edit titles, URLs, and categories inline.
- ✅ **To-do lists**:
  - Priority levels (*Normal*, *Urgent*, *Low*).
  - Due dates with quick picks (*Today*, *Tomorrow*, *In a week*, or any date) and smart visual labels (*Today*, *Tomorrow*, *Overdue*).
  - Drag & Drop tasks between different lists.
  - Filters: *All*, *Active*, *Completed*.
- 📝 **Quick notes with Markdown support**:
  - Notes show as formatted Markdown; click a note to edit it and click outside to return to the preview.
  - Supports headings (`#`, `##`), **bold**, *italic*, inline code, and interactive checklists (`- [ ]`, `- [x]`) that can be checked directly in the preview.
- 📅 **Monthly mini calendar**:
  - Shows the week number according to the **ISO 8601** standard (`Wk`).
  - Navigate between months and highlight the current day.
- 🌦️ **Weather & 5-day forecast**:
  - Integrates with **MSN Weather** via the included Cloudflare Worker CORS proxy (`workers/msn-weather-proxy/`) for the selected city (**Sibiu** by default), with clickable links directly to each city's MSN Weather forecast page.
  - Automatically falls back to the Open-Meteo API when no Worker URL is configured (or if unreachable) and uses local preview data when offline.
- 🌍 **World clocks**:
  - Display the current time in multiple time zones simultaneously (Bucharest, London, New York, Tokyo, etc.).
- ⏳ **Countdowns**:
  - Track the days and hours remaining until important events or deadlines.
- 🎨 **Visual customization (Glassmorphism & themes)**:
  - Switch panel themes: **Dark** / **Light**.
  - Six accent colors: *Emerald*, *Sky Blue*, *Royal Violet*, *Amber*, *Coral Pink*, and *Turquoise*.
  - Fine-tune glass opacity, blur, and background dimming.
  - **Hide widgets** (footer) to keep only the clock and search over the background.
  - Use 4K Unsplash images (Automotive, Software, Radar, or calm **Nature** landscapes), minimalist gradients, custom URLs, or upload local files saved in **IndexedDB** (without localStorage's 5 MB limit).
- ↩️ **Undo deletions**:
  - Use the dedicated **Undo** button or the `Ctrl+Z` keyboard shortcut to restore deleted items.
- 🌐 **Universal search (Ctrl+K or `/`)**:
  - Instantly search all links, tasks, notes, and events in the dashboard, or search the web directly (Google, DuckDuckGo, YouTube, GitHub).
- 💾 **Backup & Import**:
  - Export and restore the complete state in JSON format, with schema validation (`schemaVersion`), payload sanitization, and a confirmation prompt before overwriting current data.
  - **Import browser bookmarks (.html)**: automatically converts folders exported from Chrome / Firefox into link subgroups.
- ⚡ **100% offline-first & installable PWA**:
  - Tailwind CSS v4 (precompiled into `vendor/tailwind.css`) and fonts (Inter & JetBrains Mono) are hosted locally in the project (`vendor/`), ensuring instant loading without external dependencies.
  - Includes a Web App Manifest (`manifest.webmanifest`) and a generated Service Worker (`sw.js`) so the app can be installed and works offline over `http://` / `https://` (caching the app shell, recent weather responses, and viewed background/favicon images; `file://` and the browser extension skip service worker registration).
- 🛡️ **Content Security Policy & hardened HTML escaping**:
  - Strict CSP in `index.html` and the extension manifest, plus full HTML attribute/text escaping (`&`, `<`, `>`, `"`, `'`) in notes and rendered widgets.
- 🌍 **Romanian & English UI (i18n)**:
  - Defaults to Romanian (`ro`), with instant live switching to English (`en`) in **Aspect & Preferințe**.
- 🔥 **Habit Tracker, Pomodoro daily stats & configurable shortcuts**:
  - Track daily habits with 7-day check grids and automatic current/best streaks (`src/widgets/habits.js`).
  - Pomodoro timer records completed focus sessions per day with a 7-day mini bar chart (`src/pomodoro-stats.js`).
  - Customize all 6 global keyboard shortcuts (`search`, `quickSearch`, `undo`, `toggleWidgets`, `nextBackground`, `lockLayout`) via the **Keyboard Shortcuts** modal.
- ☁️ **Cross-device sync**:
  - **Chrome / Brave Profile Sync** (`chrome.storage.sync`) with automatic chunking when running as the browser extension.
  - **End-to-End Encrypted Cloud Sync** via [`workers/sync-proxy/`](./workers/sync-proxy/README.md) (Cloudflare Worker + KV): snapshots are encrypted locally with AES-256-GCM (PBKDF2-SHA256) before leaving the browser.

---

## 🚀 How to Run

As a static web application (HTML5, Tailwind CSS, Vanilla JavaScript), it requires no package installation or build tools to run:

1. Clone the repository:
   ```bash
   git clone https://github.com/radunicula/FocusHub.git
   ```
2. Open `index.html` in any modern browser (Chrome, Firefox, Brave, Edge), or run a simple local server:
   ```bash
   python3 -m http.server 8000
   ```

### Brave / Chrome New Tab Extension

You can also load FocusHub as a New Tab replacement extension (where **MSN Weather** connects directly via extension `host_permissions` with no proxy needed):

1. Build the unpacked extension folder (`extension/`):
   ```bash
   npm run build
   ```
2. Open `brave://extensions/` (or `chrome://extensions/`), enable **Developer mode**, click **Load unpacked**, and select the `extension/` folder.
3. Package a Chrome Web Store `.zip` archive or bump the version across `package.json` and `extension/manifest.json`:
   ```bash
   npm run version:bump -- patch   # or minor / major / X.Y.Z
   npm run package:extension       # outputs dist/focushub-extension-v<version>.zip
   ```

## 🛠️ Development

The source code lives in ES modules under `src/`. Three generated files are committed so the app runs without any build step (including when `index.html` is opened directly from disk):

- `app.js` — minified bundle of `src/` produced by [esbuild](https://esbuild.github.io/). **Do not edit it by hand.**
- `vendor/tailwind.css` — precompiled Tailwind CSS v4 (configured via `@theme` and `@source` in `tailwind.input.css`).
- `sw.js` — generated PWA Service Worker produced from `src/sw.template.js`. **Do not edit it by hand.**

After changing anything in `src/`, `index.html`, or `tailwind.input.css`, rebuild and verify:

```bash
npm install
npm run build              # build:js + build:css + build:sw + build:extension
npm run build:sw           # regenerate sw.js with updated precache manifest & hash
npm run package:extension  # build and package dist/focushub-extension-v<version>.zip
npm run version:bump       # bump semver (patch|minor|major|X.Y.Z) and rebuild
npm run watch:js           # rebuild app.js with inline sourcemaps while editing
npm run watch:css     # rebuild vendor/tailwind.css automatically while editing
npm run lint          # run ESLint
npm run format        # format files with Prettier
npm run format:check  # check Prettier formatting
npm test              # run Vitest unit tests
npm run check         # run lint, format:check, and test together
```

CI (`.github/workflows/ci.yml`) runs `npm run lint`, `npm run format:check`, `npm test`, and verifies that `app.js`, `vendor/tailwind.css`, and `sw.js` are up to date with `src/`.

Tailwind v4 only picks up class names that appear literally in `index.html` and `src/**/*.js` (see `@source` in `tailwind.input.css`), so avoid building class names dynamically (e.g. `` `bg-${color}-500` ``).

### Project structure

```text
src/
├── main.js             # entry point: initializes all features
├── constants.js        # app version, storage keys, backgrounds, palettes, cities, quotes
├── defaults.js         # default workspaces and widgets
├── i18n.js             # Romanian (default) & English translations and DOM translator
├── state.js            # persistence, migrations, undo (Ctrl+Z), sync save hooks
├── utils.js            # escaping, URL helpers, toasts, debounce, ISO week number
├── habits-utils.js     # date keys, 7-day windows, streak calculation
├── pomodoro-stats.js   # daily Pomodoro session aggregation & 30-day pruning
├── shortcuts.js        # shortcut normalization, matching, and sanitization
├── shortcuts-ui.js     # keyboard shortcut configuration modal
├── storage/            # IndexedDB, local auto-sync, E2E crypto, Chrome Sync & Cloud Sync
├── workspaces.js       # workspace tabs
├── clock.js            # clock, date, greeting
├── search.js           # global search (Ctrl+K or /) & configurable shortcuts
├── backup.js           # JSON export/import, bookmark import, sync wiring
├── backup-schema.js    # backup JSON schema validation and sanitization
├── bookmarks.js        # Netscape bookmarks HTML parser
├── canvas.js           # widget layout, drag, resize, link/task drag & drop
├── appearance.js       # background, theme, language, accent color, glass effect
├── weather.js          # header weather & shared weather cache
├── weather-msn.js      # MSN Weather URL builder, icon mapping & payload parsers
├── pwa.js              # service worker registration for http(s) origins
├── sw.template.js      # service worker template compiled into sw.js
├── quotes.js           # footer quotes
└── widgets/            # one module per widget type (incl. habits.js) + manager.js
```

Cloudflare Workers live under `workers/msn-weather-proxy/` and `workers/sync-proxy/`.

Imported ES module bindings are read-only, so shared mutable values are changed through setters exported by their owning module (e.g. `setState()` in `state.js`).
