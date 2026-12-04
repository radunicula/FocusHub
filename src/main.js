/**
 * FocusHub — application entry point.
 * Source modules live in src/ and are bundled into app.js with `npm run build:js`.
 */

import { APP_VERSION } from './constants.js';
import { applyDomTranslations, setLang } from './i18n.js';
import { saveMigratedStateIfNeeded, state } from './state.js';
import { renderWorkspacesBar } from './workspaces.js';
import { initGreetingAndFocus, updateClock } from './clock.js';
import { initGlobalSearchAndShortcuts } from './search.js';
import { initBackupControls } from './backup.js';
import { initMultiWidgetControls } from './widgets/manager.js';
import { initBackgroundAndVisualSettings } from './appearance.js';
import { initWeatherWidget } from './weather.js';
import { initQuotes } from './quotes.js';
import { registerServiceWorker } from './pwa.js';
import { initShortcutsModal } from './shortcuts-ui.js';

// ==========================================================================
// 11. APPLICATION INITIALIZATION
// ==========================================================================

function init() {
  setLang(state.lang);
  applyDomTranslations();

  const versionEl = document.getElementById('app-version-label');
  if (versionEl) versionEl.textContent = `v${APP_VERSION}`;

  updateClock();
  setInterval(updateClock, 1000);

  renderWorkspacesBar();
  initGreetingAndFocus();
  initGlobalSearchAndShortcuts();
  initBackupControls();
  initBackgroundAndVisualSettings();
  initWeatherWidget();
  initMultiWidgetControls();
  initQuotes();
  initShortcutsModal();
  saveMigratedStateIfNeeded();
  registerServiceWorker();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
