export const SUPPORTED_LANGS = ['ro', 'en'];
export const DEFAULT_LANG = 'ro';

let currentLang = DEFAULT_LANG;

export const TRANSLATIONS = {
  ro: {
    // Header & global controls
    'header.addWidget': 'Adaugă panou',
    'header.addWidgetTitle': 'Adaugă un panou nou în spațiul de lucru curent',
    'header.widgets': 'Panouri',
    'header.widgetsTitle': 'Afișează sau ascunde panourile din spațiul curent',
    'header.widgetsInWorkspace': 'Panouri în acest spațiu',
    'header.showAll': 'Arată toate',
    'header.arrange': 'Aranjează',
    'header.arrangeTitle': 'Aranjează automat toate panourile din spațiul curent',
    'header.lock': 'Blochează',
    'header.unlock': 'Deblochează',
    'header.lockTitle': 'Blochează sau deblochează pozițiile și dimensiunile panourilor',
    'header.backupSync': 'Backup & Sync',
    'header.backupTitle': 'Backup JSON, sincronizare și import bookmark-uri',

    // Add widget menu
    'widget.links.name': 'Link-uri rapide',
    'widget.links.desc': 'Link-uri organizate pe subgrupuri',
    'widget.todo.name': 'Listă To-Do',
    'widget.todo.desc': 'Cu termene limită și priorități',
    'widget.notes.name': 'Notițe',
    'widget.notes.desc': 'Text liber cu suport Markdown',
    'widget.calendar.name': 'Calendar',
    'widget.calendar.desc': 'Luna curentă cu numărul săptămânii',
    'widget.forecast.name': 'Prognoză 5 zile',
    'widget.forecast.desc': 'Temperaturi și șanse de precipitații',
    'widget.clocks.name': 'Ceasuri globale',
    'widget.clocks.desc': 'Ora exactă în alte fusuri orare',
    'widget.countdown.name': 'Numărătoare inversă',
    'widget.countdown.desc': 'Zile rămase până la evenimente',
    'widget.snippets.name': 'Snippet-uri & Comenzi',
    'widget.snippets.desc': 'Copiere cu 1 click pentru CLI, Git & șabloane',
    'widget.pomodoro.name': 'Cronometru Pomodoro',
    'widget.pomodoro.desc': 'Cronometru de focus cu statistici zilnice',
    'widget.converters.name': 'Convertoare inginerești',
    'widget.converters.desc': 'Hex/Dec/Bin, Endianness, RF & Viteză',
    'widget.habits.name': 'Habit Tracker',
    'widget.habits.desc': 'Obiceiuri zilnice și serii (streaks)',

    // Clock & greeting
    'clock.week': 'Săpt. {n}',
    'clock.weekTitle': 'Numărul săptămânii din an (standard ISO 8601)',
    'clock.morning': 'Bună dimineața',
    'clock.afternoon': 'Bună ziua',
    'clock.evening': 'Bună seara',
    'clock.defaultName': 'Explorator',
    'clock.editNameTitle': 'Click pentru a-ți edita numele',

    // Search
    'search.placeholder': 'Caută link-uri, notițe sau pe web... ({shortcut})',
    'search.placeholderShort': 'Caută link-uri, notițe, web…',
    'search.engineTitle': 'Click pentru a schimba motorul de căutare',
    'search.webPrompt': 'Caută „{query}” pe {engine}',
    'search.open': 'Deschide ↗',
    'search.copy': 'Copiază 📋',
    'search.goToPanel': 'Mergi la panou →',
    'search.copiedSnippet': '✓ Am copiat snippet-ul „{title}”!',

    // Undo
    'undo.btn': '↩ Anulează',
    'undo.btnTitle': 'Anulează ultima ștergere',

    // Weather
    'weather.selectCity': 'Alege orașul',
    'weather.proxyLabel': 'Proxy Vreme MSN (Cloudflare Worker)',
    'weather.save': 'Salvează',
    'weather.sourceFallback': 'Sursă: Open-Meteo (rezervă)',
    'weather.openMsnTitle': 'Deschide prognoza pe MSN Weather',
    'weather.changeCityTitle': 'Schimbă orașul și sursa meteo',

    // Visual settings & language
    'settings.title': 'Aspect & Preferințe',
    'settings.reset': 'Resetează',
    'settings.language': 'Limbă / Language',
    'settings.panelTheme': 'Temă panouri',
    'settings.dark': '🌙 Întunecată',
    'settings.light': '☀️ Luminoasă',
    'settings.auto': '💻 Auto',
    'settings.bgCategory': 'Categorie fundal',
    'settings.catAll': '✨ Toate',
    'settings.catAutomotive': '🚗 Auto',
    'settings.catSoftware': '💻 Software',
    'settings.catRadar': '📡 Radar',
    'settings.catNature': '🌿 Natură',
    'settings.dailyAuto': 'Schimbă fundalul automat zilnic',
    'settings.accentColor': 'Culoare de accent',
    'settings.customBg': 'Imagine proprie (URL sau din calculator)',
    'settings.apply': 'Aplică',
    'settings.chooseLocalBg': 'Alege o imagine din calculator...',
    'settings.overlayDim': 'Întunecare fundal',
    'settings.panelOpacity': 'Opacitate panouri',
    'settings.glassBlur': 'Estompare sticlă (panouri)',
    'settings.shortcutsBtn': '⌨️ Scurtături tastatură',

    // Footer
    'footer.changeBg': 'Schimbă fundalul',
    'footer.changeBgTitle': 'Schimbă imaginea de fundal',
    'footer.modePrefix': 'Mod:',
    'footer.modeTitle': 'Comută între poze Unsplash, gradiente și imagini proprii',
    'footer.modeUnsplash': 'Poză 4K Unsplash',
    'footer.modeGradient': 'Gradient',
    'footer.modeCustom': 'Imagine proprie',
    'footer.customLocation': '🖼️ Imagine proprie',
    'footer.aspect': 'Aspect',
    'footer.aspectTitle': 'Temă, culoare de accent, fundal și efect de sticlă',
    'footer.hideWidgets': 'Ascunde panouri',
    'footer.showWidgets': 'Arată panouri',
    'footer.toggleWidgetsTitle': 'Ascunde panourile pentru a vedea fundalul',
    'footer.hint':
      'Trage panourile de bara de sus • trage link-uri și sarcini între liste • {undo} anulează ștergerea',
    'footer.nextQuoteTitle': 'Citatul următor',

    // Backup & Sync
    'backup.title': 'Backup date (JSON)',
    'backup.desc':
      'Toate spațiile de lucru, link-urile, sarcinile, notițele, setările și fundalul.',
    'backup.download': 'Descarcă Backup (.json)',
    'backup.restore': 'Restaurează din Backup (.json)',
    'backup.confirmImport':
      'Importul acestui backup va înlocui toate spațiile de lucru și setările curente. Continui?',
    'backup.autosyncTitle': 'Auto-Sync fișier (.json)',
    'backup.autosyncDesc':
      'Conectează un fișier local .json (ex. în OneDrive) pentru salvare automată.',
    'backup.bookmarksTitle': 'Bookmark-uri browser',
    'backup.bookmarksDesc':
      'Exportă bookmark-urile din Chrome/Firefox ca .html, apoi încarcă fișierul aici.',
    'backup.bookmarksBtn': 'Importă Bookmark-uri (.html)',
    'backup.chromeSyncTitle': 'Sincronizare Chrome/Brave',
    'backup.chromeSyncDesc':
      'Sincronizează automat spațiile și setările prin profilul browserului.',
    'backup.chromeSyncEnable': 'Activează sincronizarea automată',
    'backup.syncPush': 'Trimite acum',
    'backup.syncPull': 'Preia acum',
    'backup.cloudSyncTitle': 'Sincronizare Cloud E2E (Cloudflare)',
    'backup.cloudSyncDesc':
      'Datele sunt criptate local (AES-256-GCM) înainte de a fi trimise spre Worker-ul tău.',
    'backup.cloudWorkerUrl': 'URL Worker Sync',
    'backup.cloudVaultId': 'ID Seif (Vault ID)',
    'backup.cloudGenerate': 'Generează',
    'backup.cloudPassphrase': 'Parolă criptare (nu părăsește dispozitivul)',
    'backup.cloudRemember': 'Memorează parola pe acest browser',
    'backup.cloudEnable': 'Sincronizare automată la salvare',

    // Widgets manager & markdown
    'manager.visible': 'Vizibil',
    'manager.hidden': 'Ascuns',
    'manager.weatherCorner': '☀️ Widget Meteo (Colț)',
    'notes.empty': 'Notiță goală — apasă „Edit” pentru a începe să scrii.',
    'notes.edit': 'Editează',
    'notes.preview': 'Previzualizare',

    // Pomodoro
    'pomodoro.focus': 'Focus',
    'pomodoro.short': 'Pauză scurtă',
    'pomodoro.long': 'Pauză lungă',
    'pomodoro.currentTask': 'Sarcina curentă de focus',
    'pomodoro.selectTask': '— Alege o sarcină activă —',
    'pomodoro.start': '▶ Start',
    'pomodoro.pause': '⏸ Pauză',
    'pomodoro.reset': '↺ Reset',
    'pomodoro.next': '⏭ Următor',
    'pomodoro.sessions': '🍅 {count} sesiuni finalizate',
    'pomodoro.resetCount': 'Resetează',
    'pomodoro.focusDone': 'Sesiune de focus finalizată! Ia o pauză.',
    'pomodoro.breakDone': 'Pauza s-a terminat! Gata de focus.',
    'pomodoro.statsSummary': 'Azi: {today} ({todayMin}m) • 7 zile: {week} ({weekMin}m)',

    // Habits
    'habits.addPlaceholder': 'Nume obicei (ex: Citit 20 min)',
    'habits.addBtn': 'Adaugă',
    'habits.cancelBtn': 'Anulează',
    'habits.empty': 'Niciun obicei adăugat. Apasă + pentru a începe.',
    'habits.footer': '{done}/{total} azi • Cel mai bun streak: 🔥 {best}z',
    'habits.deleteTitle': 'Șterge obiceiul',
    'habits.addTitle': 'Adaugă obicei nou',

    // Keyboard shortcuts modal
    'shortcuts.title': 'Scurtături de tastatură',
    'shortcuts.desc': 'Apasă pe o combinație pentru a o schimba. Apasă Esc pentru a anula.',
    'shortcuts.pressKeys': 'Apasă tastele...',
    'shortcuts.resetAll': 'Resetează la implicit',
    'shortcuts.close': 'Închide',
    'shortcuts.conflict': '⚠️ Combinația „{key}” este deja folosită!',
    'shortcuts.saved': '✓ Scurtătură salvată: {key}',
    'shortcuts.resetDone': '✓ Scurtăturile au fost resetate.',
    'shortcuts.action.search': 'Focus pe căutarea rapidă',
    'shortcuts.action.quickSearch': 'Deschide căutarea cu o singură tastă',
    'shortcuts.action.undo': 'Anulează ultima ștergere',
    'shortcuts.action.toggleWidgets': 'Ascunde / arată panourile',
    'shortcuts.action.nextBackground': 'Schimbă fundalul',
    'shortcuts.action.lockLayout': 'Blochează / deblochează layout-ul',
  },

  en: {
    // Header & global controls
    'header.addWidget': 'Add Widget',
    'header.addWidgetTitle': 'Add a new widget to the current workspace',
    'header.widgets': 'Widgets',
    'header.widgetsTitle': 'Show or hide widgets in the current workspace',
    'header.widgetsInWorkspace': 'Widgets in this workspace',
    'header.showAll': 'Show all',
    'header.arrange': 'Arrange',
    'header.arrangeTitle': 'Arrange all widgets in the current workspace',
    'header.lock': 'Lock',
    'header.unlock': 'Unlock',
    'header.lockTitle': 'Lock or unlock widget positions and sizes',
    'header.backupSync': 'Backup & Sync',
    'header.backupTitle': 'JSON backup, cross-device sync, and bookmark import',

    // Add widget menu
    'widget.links.name': 'Quick Links',
    'widget.links.desc': 'Links organized into subgroups',
    'widget.todo.name': 'To-Do List',
    'widget.todo.desc': 'With due dates and priorities',
    'widget.notes.name': 'Note',
    'widget.notes.desc': 'Free-form text with Markdown support',
    'widget.calendar.name': 'Calendar',
    'widget.calendar.desc': 'Current month with week numbers',
    'widget.forecast.name': '5-Day Forecast',
    'widget.forecast.desc': 'Temperatures and chance of rain',
    'widget.clocks.name': 'World Clocks',
    'widget.clocks.desc': 'Time in other time zones',
    'widget.countdown.name': 'Countdown',
    'widget.countdown.desc': 'Days remaining until events',
    'widget.snippets.name': 'Snippets & Commands',
    'widget.snippets.desc': '1-click copy CLI, XCP, Git & templates',
    'widget.pomodoro.name': 'Pomodoro Timer',
    'widget.pomodoro.desc': 'Focus timer with daily statistics',
    'widget.converters.name': 'Engineering Converters',
    'widget.converters.desc': 'Hex/Dec/Bin, Endianness, RF & Speed',
    'widget.habits.name': 'Habit Tracker',
    'widget.habits.desc': 'Daily habits and streaks',

    // Clock & greeting
    'clock.week': 'Week {n}',
    'clock.weekTitle': 'Week number of the year (ISO 8601 standard)',
    'clock.morning': 'Good morning',
    'clock.afternoon': 'Good afternoon',
    'clock.evening': 'Good evening',
    'clock.defaultName': 'Explorer',
    'clock.editNameTitle': 'Click to edit your name',

    // Search
    'search.placeholder': 'Search links, notes, or the web... ({shortcut})',
    'search.placeholderShort': 'Search links, notes, web…',
    'search.engineTitle': 'Click to change the web search engine',
    'search.webPrompt': 'Search “{query}” on {engine}',
    'search.open': 'Open ↗',
    'search.copy': 'Copy 📋',
    'search.goToPanel': 'Go to panel →',
    'search.copiedSnippet': '✓ Copied snippet “{title}”!',

    // Undo
    'undo.btn': '↩ Undo',
    'undo.btnTitle': 'Undo deletion',

    // Weather
    'weather.selectCity': 'Select a city',
    'weather.proxyLabel': 'MSN Weather Proxy (Cloudflare Worker)',
    'weather.save': 'Save',
    'weather.sourceFallback': 'Source: Open-Meteo (fallback)',
    'weather.openMsnTitle': 'Open forecast on MSN Weather',
    'weather.changeCityTitle': 'Change city & weather source',

    // Visual settings & language
    'settings.title': 'Appearance',
    'settings.reset': 'Reset',
    'settings.language': 'Language / Limbă',
    'settings.panelTheme': 'Panel theme',
    'settings.dark': '🌙 Dark',
    'settings.light': '☀️ Light',
    'settings.auto': '💻 Auto',
    'settings.bgCategory': 'Background theme category',
    'settings.catAll': '✨ All',
    'settings.catAutomotive': '🚗 Automotive',
    'settings.catSoftware': '💻 Software',
    'settings.catRadar': '📡 Radar',
    'settings.catNature': '🌿 Nature',
    'settings.dailyAuto': 'Auto-change background daily',
    'settings.accentColor': 'Accent color',
    'settings.customBg': 'Custom background image (URL or local file)',
    'settings.apply': 'Apply',
    'settings.chooseLocalBg': 'Choose an image from your computer...',
    'settings.overlayDim': 'Background overlay',
    'settings.panelOpacity': 'Panel opacity',
    'settings.glassBlur': 'Glass blur (panels)',
    'settings.shortcutsBtn': '⌨️ Keyboard shortcuts',

    // Footer
    'footer.changeBg': 'Change Background',
    'footer.changeBgTitle': 'Change background image',
    'footer.modePrefix': 'Mode:',
    'footer.modeTitle': 'Switch between Unsplash photos, gradients, and custom images',
    'footer.modeUnsplash': '4K Unsplash Photo',
    'footer.modeGradient': 'Gradient',
    'footer.modeCustom': 'Custom Image',
    'footer.customLocation': '🖼️ Custom image',
    'footer.aspect': 'Aspect',
    'footer.aspectTitle': 'Theme, accent color, custom background, and glass effect',
    'footer.hideWidgets': 'Hide widgets',
    'footer.showWidgets': 'Show widgets',
    'footer.toggleWidgetsTitle': 'Hide widgets to enjoy the background',
    'footer.hint':
      'Drag widgets by their top bar • drag links and tasks between lists • {undo} undoes deletion',
    'footer.nextQuoteTitle': 'Next quote',

    // Backup & Sync
    'backup.title': 'Data Backup (JSON)',
    'backup.desc': 'All workspaces, links, tasks, notes, settings, and custom background.',
    'backup.download': 'Download Backup (.json)',
    'backup.restore': 'Restore from Backup (.json)',
    'backup.confirmImport':
      'Importing this backup will replace all your current workspaces and settings. Continue?',
    'backup.autosyncTitle': 'Auto-Sync File (.json)',
    'backup.autosyncDesc': 'Link a local .json file (e.g. in OneDrive) to auto-save changes.',
    'backup.bookmarksTitle': 'Browser bookmarks',
    'backup.bookmarksDesc':
      'Export bookmarks from Chrome/Firefox as an .html file, then upload it here.',
    'backup.bookmarksBtn': 'Import Bookmarks (.html)',
    'backup.chromeSyncTitle': 'Chrome / Brave Profile Sync',
    'backup.chromeSyncDesc': 'Sync workspaces and settings automatically across browser profiles.',
    'backup.chromeSyncEnable': 'Enable automatic Chrome Sync',
    'backup.syncPush': 'Push now',
    'backup.syncPull': 'Pull now',
    'backup.cloudSyncTitle': 'E2E Cloud Sync (Cloudflare)',
    'backup.cloudSyncDesc': 'Data is encrypted locally (AES-256-GCM) before leaving your browser.',
    'backup.cloudWorkerUrl': 'Sync Worker URL',
    'backup.cloudVaultId': 'Vault ID',
    'backup.cloudGenerate': 'Generate',
    'backup.cloudPassphrase': 'Encryption passphrase (never leaves device)',
    'backup.cloudRemember': 'Remember passphrase on this browser',
    'backup.cloudEnable': 'Auto-sync on save',

    // Widgets manager & markdown
    'manager.visible': 'Visible',
    'manager.hidden': 'Hidden',
    'manager.weatherCorner': '☀️ Weather Widget (Corner)',
    'notes.empty': 'Empty note — click “Edit” to start writing.',
    'notes.edit': 'Edit',
    'notes.preview': 'Preview',

    // Pomodoro
    'pomodoro.focus': 'Focus',
    'pomodoro.short': 'Short',
    'pomodoro.long': 'Long',
    'pomodoro.currentTask': 'Current focus task',
    'pomodoro.selectTask': '— Select an active To-Do task —',
    'pomodoro.start': '▶ Start',
    'pomodoro.pause': '⏸ Pause',
    'pomodoro.reset': '↺ Reset',
    'pomodoro.next': '⏭ Next',
    'pomodoro.sessions': '🍅 {count} sessions completed',
    'pomodoro.resetCount': 'Reset count',
    'pomodoro.focusDone': 'Focus session complete! Take a break.',
    'pomodoro.breakDone': 'Break finished! Ready to focus.',
    'pomodoro.statsSummary': 'Today: {today} ({todayMin}m) • 7d: {week} ({weekMin}m)',

    // Habits
    'habits.addPlaceholder': 'Habit name (e.g. Read 20 min)',
    'habits.addBtn': 'Add',
    'habits.cancelBtn': 'Cancel',
    'habits.empty': 'No habits yet. Click + to start tracking.',
    'habits.footer': '{done}/{total} today • Best streak: 🔥 {best}d',
    'habits.deleteTitle': 'Delete habit',
    'habits.addTitle': 'Add new habit',

    // Keyboard shortcuts modal
    'shortcuts.title': 'Keyboard Shortcuts',
    'shortcuts.desc': 'Click a shortcut button to record a new key combo. Press Esc to cancel.',
    'shortcuts.pressKeys': 'Press keys...',
    'shortcuts.resetAll': 'Reset defaults',
    'shortcuts.close': 'Close',
    'shortcuts.conflict': '⚠️ Shortcut “{key}” is already assigned!',
    'shortcuts.saved': '✓ Shortcut saved: {key}',
    'shortcuts.resetDone': '✓ Shortcuts restored to defaults.',
    'shortcuts.action.search': 'Focus quick search',
    'shortcuts.action.quickSearch': 'Single-key search shortcut',
    'shortcuts.action.undo': 'Undo last deletion',
    'shortcuts.action.toggleWidgets': 'Hide / show widgets',
    'shortcuts.action.nextBackground': 'Next background image',
    'shortcuts.action.lockLayout': 'Lock / unlock widget layout',
  },
};

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  return currentLang;
}

export function getLocale() {
  return currentLang === 'ro' ? 'ro-RO' : 'en-US';
}

export function t(key, vars = {}) {
  const template = TRANSLATIONS[currentLang]?.[key] ?? TRANSLATIONS.en?.[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (_, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : `{${name}}`
  );
}

export function applyDomTranslations(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  if (root.documentElement) {
    root.documentElement.lang = currentLang;
  }

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });

  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });

  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (key) el.setAttribute('aria-label', t(key));
  });
}
