import { describe, it, expect } from 'vitest';
import {
  CHROME_SYNC_CHUNK_SIZE,
  CHROME_SYNC_MAX_BYTES,
  packChromeSyncChunks,
  unpackChromeSyncChunks,
} from '../src/storage/chrome-sync.js';

describe('chrome-sync chunking', () => {
  it('packs and unpacks multi-chunk payloads accurately', () => {
    const bigNote = 'X'.repeat(CHROME_SYNC_CHUNK_SIZE * 2 + 250);
    const payload = {
      userName: 'Radu',
      updatedAt: 1700000000000,
      workspaces: [
        {
          id: 'ws-main',
          name: 'Main',
          widgets: [{ id: 'w1', type: 'notes', data: { content: bigNote } }],
        },
      ],
    };

    const packed = packChromeSyncChunks(payload);
    expect(packed.ok).toBe(true);
    expect(packed.count).toBeGreaterThanOrEqual(3);

    const unpacked = unpackChromeSyncChunks(packed.chunks);
    expect(unpacked).not.toBeNull();
    expect(unpacked.updatedAt).toBe(1700000000000);
    expect(unpacked.state.workspaces[0].widgets[0].data.content).toBe(bigNote);
  });

  it('rejects payloads exceeding Chrome Sync quota', () => {
    const huge = {
      userName: 'Radu',
      workspaces: [{ id: 'ws-1', name: 'A'.repeat(CHROME_SYNC_MAX_BYTES + 1000), widgets: [] }],
    };
    const packed = packChromeSyncChunks(huge);
    expect(packed.ok).toBe(false);
    expect(packed.error).toContain('exceeds Chrome Sync limit');
  });

  it('returns null when chunks are missing or corrupted', () => {
    const packed = packChromeSyncChunks({
      userName: 'Radu',
      workspaces: [{ id: 'ws-1', name: 'A'.repeat(CHROME_SYNC_CHUNK_SIZE + 50), widgets: [] }],
    });
    expect(packed.ok).toBe(true);

    const missingChunk = { ...packed.chunks };
    delete missingChunk.fh_sync_1;
    expect(unpackChromeSyncChunks(missingChunk)).toBeNull();

    const badJson = { fh_sync_meta: { v: 1, count: 1, updatedAt: 1 }, fh_sync_0: '{bad' };
    expect(unpackChromeSyncChunks(badJson)).toBeNull();
  });
});
