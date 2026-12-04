// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  decryptSyncPayload,
  deriveAuthToken,
  encryptSyncPayload,
  stripBinaryBackgrounds,
} from '../src/storage/sync-crypto.js';

describe('sync-crypto', () => {
  it('encrypts and decrypts payloads roundtrip with AES-GCM', async () => {
    const sample = { userName: 'Radu', workspaces: [{ id: 'ws-1', name: 'Main', widgets: [] }] };
    const envelope = await encryptSyncPayload(sample, 'super-secret-passphrase');

    expect(envelope.v).toBe(1);
    expect(envelope.alg).toBe('AES-GCM');
    expect(typeof envelope.ct).toBe('string');

    const decrypted = await decryptSyncPayload(envelope, 'super-secret-passphrase');
    expect(decrypted).toEqual(sample);
  });

  it('rejects wrong passphrase or tampered ciphertext', async () => {
    const envelope = await encryptSyncPayload({ hello: 'world' }, 'correct-pass');

    await expect(decryptSyncPayload(envelope, 'wrong-pass')).rejects.toThrow();

    const tampered = { ...envelope, ct: 'AAAA' + envelope.ct.slice(4) };
    await expect(decryptSyncPayload(tampered, 'correct-pass')).rejects.toThrow();
  });

  it('derives deterministic auth tokens distinct per vault and passphrase', async () => {
    const t1 = await deriveAuthToken('vault-1', 'pass-1');
    const t2 = await deriveAuthToken('vault-1', 'pass-1');
    const t3 = await deriveAuthToken('vault-2', 'pass-1');
    const t4 = await deriveAuthToken('vault-1', 'pass-2');

    expect(t1).toBe(t2);
    expect(t1).toHaveLength(64);
    expect(t1).not.toBe(t3);
    expect(t1).not.toBe(t4);
  });

  it('strips binary background data URLs without mutating input', () => {
    const original = {
      userName: 'Radu',
      customBgDataUrl: 'data:image/png;base64,AAA',
      background: { mode: 'custom', customUrl: 'data:image/jpeg;base64,BBB' },
    };
    const cleaned = stripBinaryBackgrounds(original);
    expect(cleaned.customBgDataUrl).toBeUndefined();
    expect(cleaned.background.customUrl).toBe('');
    expect(original.customBgDataUrl).toBe('data:image/png;base64,AAA');
  });
});
