import { describe, it, expect } from 'vitest';
import { BACKUP_SCHEMA_VERSION, validateBackupPayload } from '../src/backup-schema.js';

describe('validateBackupPayload', () => {
  it('rejects null, arrays, and primitives', () => {
    expect(validateBackupPayload(null)).toMatchObject({
      ok: false,
      error: 'Backup must be a JSON object.',
    });
    expect(validateBackupPayload([])).toMatchObject({
      ok: false,
      error: 'Backup must be a JSON object.',
    });
    expect(validateBackupPayload('x')).toMatchObject({
      ok: false,
      error: 'Backup must be a JSON object.',
    });
  });

  it('rejects backups from newer schema versions', () => {
    const res = validateBackupPayload({ schemaVersion: 99, userName: 'Test' });
    expect(res).toEqual({
      ok: false,
      error: 'This backup was created by a newer FocusHub version.',
    });
  });

  it('rejects payloads that do not look like FocusHub', () => {
    const res = validateBackupPayload({ foo: 1 });
    expect(res).toEqual({
      ok: false,
      error: 'This file does not look like a FocusHub backup.',
    });
  });

  it('drops unknown widget types and non-object widgets with a warning', () => {
    const res = validateBackupPayload({
      workspaces: [
        {
          id: 'ws-1',
          name: 'Main',
          widgets: [
            null,
            { id: 'bad', type: 'evil-widget' },
            { id: 'ok-1', type: 'notes', title: 123, visible: 'yes', data: 'bad' },
          ],
        },
      ],
    });

    expect(res.ok).toBe(true);
    expect(res.warnings).toContain('2 invalid widget(s) were skipped.');
    expect(res.value.workspaces[0].widgets).toHaveLength(1);
    expect(res.value.workspaces[0].widgets[0]).toMatchObject({
      id: 'ok-1',
      type: 'notes',
      title: '',
      visible: true,
      data: {},
    });
  });

  it('coerces invalid widget position fields', () => {
    const res = validateBackupPayload({
      workspaces: [
        {
          id: 'ws-1',
          name: 'Main',
          widgets: [
            {
              id: 'w1',
              type: 'todo',
              position: { x: 'bad', y: NaN, width: 500, height: null, zIndex: Infinity },
            },
          ],
        },
      ],
    });

    expect(res.ok).toBe(true);
    expect(res.value.workspaces[0].widgets[0].position).toEqual({
      x: 24,
      y: 12,
      width: 500,
      height: 400,
      zIndex: 10,
    });
  });

  it('returns an error when all workspaces are invalid', () => {
    const res = validateBackupPayload({
      workspaces: [null, 'bad', []],
    });
    expect(res).toEqual({
      ok: false,
      error: 'Backup contains no valid workspaces.',
    });
  });

  it('accepts legacy top-level widgets array', () => {
    const res = validateBackupPayload({
      widgets: [{ type: 'links' }, { type: 'unknown' }],
    });

    expect(res.ok).toBe(true);
    expect(res.value.widgets).toHaveLength(1);
    expect(res.value.widgets[0].type).toBe('links');
    expect(res.warnings).toContain('1 invalid widget(s) were skipped.');
  });

  it('sanitizes background URLs and data URLs', () => {
    const validPng = 'data:image/png;base64,iVBORw0KGgo=';

    const unsafeUrl = validateBackupPayload({
      userName: 'Radu',
      background: { customUrl: 'javascript:alert(1)' },
    });
    expect(unsafeUrl.ok).toBe(true);
    expect(unsafeUrl.value.background.customUrl).toBe('');

    const badMime = validateBackupPayload({
      userName: 'Radu',
      customBgDataUrl: 'data:text/html,<h1>x</h1>',
    });
    expect(badMime.ok).toBe(true);
    expect(badMime.value.customBgDataUrl).toBeUndefined();
    expect(badMime.warnings).toContain(
      'Custom background image was skipped (invalid or too large).'
    );

    const tooLarge = validateBackupPayload(
      {
        userName: 'Radu',
        customBgDataUrl: validPng + 'A'.repeat(60),
      },
      { maxBgLength: 50 }
    );
    expect(tooLarge.ok).toBe(true);
    expect(tooLarge.value.customBgDataUrl).toBeUndefined();
    expect(tooLarge.warnings).toContain(
      'Custom background image was skipped (invalid or too large).'
    );

    const validSmall = validateBackupPayload({
      userName: 'Radu',
      customBgDataUrl: validPng,
    });
    expect(validSmall.ok).toBe(true);
    expect(validSmall.value.customBgDataUrl).toBe(validPng);
    expect(validSmall.warnings).toEqual([]);
  });

  it('strips schemaVersion and exportedAt without mutating input', () => {
    const input = {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: '2026-12-03T18:00:00.000Z',
      userName: 'Radu',
      workspaces: [{ id: 'ws-1', name: 'Main', widgets: [{ id: 'w1', type: 'notes' }] }],
    };
    const snapshot = structuredClone(input);

    const res = validateBackupPayload(input);
    expect(res.ok).toBe(true);
    expect(res.value.schemaVersion).toBeUndefined();
    expect(res.value.exportedAt).toBeUndefined();
    expect(input).toEqual(snapshot);
  });
});
