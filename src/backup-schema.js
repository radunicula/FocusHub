import { IDB_MARKER } from './constants.js';
import { isSafeLinkUrl } from './utils.js';

export const BACKUP_SCHEMA_VERSION = 3;

export const WIDGET_TYPES = [
  'links',
  'todo',
  'notes',
  'calendar',
  'forecast',
  'clocks',
  'countdown',
  'snippets',
  'pomodoro',
  'converters',
  'habits',
];

export const MAX_BG_DATA_URL_LENGTH = 20 * 1024 * 1024;

const DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif|avif);base64,/i;
const POSITION_DEFAULTS = [
  ['x', 24],
  ['y', 12],
  ['width', 380],
  ['height', 400],
  ['zIndex', 10],
];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidImageDataUrl(str, maxBgLength) {
  return typeof str === 'string' && str.length <= maxBgLength && DATA_IMAGE_RE.test(str);
}

export function validateBackupPayload(parsed, { maxBgLength = MAX_BG_DATA_URL_LENGTH } = {}) {
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Backup must be a JSON object.' };
  }

  const value = structuredClone(parsed);

  if (typeof value.schemaVersion === 'number' && value.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: 'This backup was created by a newer FocusHub version.' };
  }

  const looksLikeFocusHub =
    Array.isArray(value.workspaces) ||
    Array.isArray(value.widgets) ||
    typeof value.userName === 'string';

  if (!looksLikeFocusHub) {
    return { ok: false, error: 'This file does not look like a FocusHub backup.' };
  }

  delete value.schemaVersion;
  delete value.exportedAt;

  for (const key of ['userName', 'weatherCity', 'weatherProxyUrl', 'activeWorkspaceId']) {
    if (key in value && typeof value[key] !== 'string') {
      delete value[key];
    }
  }
  if ('lang' in value && value.lang !== 'ro' && value.lang !== 'en') {
    delete value.lang;
  }

  for (const key of ['dailyFocus', 'background', 'visual', 'shortcuts']) {
    if (key in value && !isPlainObject(value[key])) {
      delete value[key];
    }
  }

  const warnings = [];
  let droppedWidgetsCount = 0;

  const sanitizeWidgets = (list) => {
    const out = [];
    list.forEach((w, idx) => {
      if (!isPlainObject(w) || !WIDGET_TYPES.includes(w.type)) {
        droppedWidgetsCount += 1;
        return;
      }

      if (typeof w.id !== 'string' || !w.id.trim()) {
        w.id = `w-imported-${Date.now()}-${idx}`;
      }
      if (typeof w.title !== 'string') {
        w.title = '';
      }
      if (typeof w.visible !== 'boolean') {
        w.visible = true;
      }
      if (!isPlainObject(w.data)) {
        w.data = {};
      }
      if ('position' in w) {
        if (!isPlainObject(w.position)) {
          delete w.position;
        } else {
          for (const [prop, fallback] of POSITION_DEFAULTS) {
            if (typeof w.position[prop] !== 'number' || !Number.isFinite(w.position[prop])) {
              w.position[prop] = fallback;
            }
          }
        }
      }
      out.push(w);
    });
    return out;
  };

  if ('workspaces' in value) {
    if (!Array.isArray(value.workspaces)) {
      return { ok: false, error: 'Backup contains no valid workspaces.' };
    }
    const validWorkspaces = value.workspaces
      .filter((ws) => isPlainObject(ws))
      .map((ws, idx) => {
        if (typeof ws.id !== 'string' || !ws.id.trim()) {
          ws.id = `ws-imported-${idx}`;
        }
        if (typeof ws.name !== 'string') {
          ws.name = 'Workspace';
        }
        ws.widgets = Array.isArray(ws.widgets) ? sanitizeWidgets(ws.widgets) : [];
        return ws;
      });

    if (validWorkspaces.length === 0) {
      return { ok: false, error: 'Backup contains no valid workspaces.' };
    }
    value.workspaces = validWorkspaces;
  }

  if (Array.isArray(value.widgets)) {
    value.widgets = sanitizeWidgets(value.widgets);
  }

  if (droppedWidgetsCount > 0) {
    warnings.push(`${droppedWidgetsCount} invalid widget(s) were skipped.`);
  }

  let bgWarned = false;
  if ('customBgDataUrl' in value && !isValidImageDataUrl(value.customBgDataUrl, maxBgLength)) {
    delete value.customBgDataUrl;
    bgWarned = true;
  }

  if (isPlainObject(value.background) && 'customUrl' in value.background) {
    const cu = value.background.customUrl;
    if (typeof cu !== 'string') {
      value.background.customUrl = '';
    } else if (cu.startsWith('data:')) {
      if (!isValidImageDataUrl(cu, maxBgLength)) {
        value.background.customUrl = '';
        bgWarned = true;
      }
    } else if (cu !== '' && cu !== IDB_MARKER && !isSafeLinkUrl(cu)) {
      value.background.customUrl = '';
    }
  }

  if (bgWarned) {
    warnings.push('Custom background image was skipped (invalid or too large).');
  }

  return { ok: true, value, warnings };
}
