// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import worker from '../workers/sync-proxy/worker.js';

function createMockKv() {
  const store = new Map();
  return {
    store,
    async get(key, type) {
      const val = store.get(key);
      if (val == null) return null;
      return type === 'json' ? JSON.parse(val) : val;
    },
    async put(key, val) {
      store.set(key, val);
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

const VALID_TOKEN = 'a'.repeat(64);
const OTHER_TOKEN = 'b'.repeat(64);
const VALID_VAULT = 'vault_test_12345';
const SAMPLE_ENVELOPE = {
  v: 1,
  alg: 'AES-GCM',
  kdf: 'PBKDF2-SHA256',
  iter: 210000,
  salt: 'c2FsdA==',
  iv: 'aXY=',
  ct: 'Y2lwaGVydGV4dA==',
};

describe('sync-proxy worker', () => {
  let env;

  beforeEach(() => {
    env = {
      ALLOWED_ORIGINS: 'null,http://localhost:8000',
      SYNC_KV: createMockKv(),
    };
  });

  it('blocks disallowed origins with 403', async () => {
    const req = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'GET',
      headers: { Origin: 'https://evil.example', Authorization: `Bearer ${VALID_TOKEN}` },
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(403);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('handles OPTIONS preflight with 204', async () => {
    const req = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:8000' },
    });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:8000');
  });

  it('rejects invalid vault ID with 400 and missing/short token with 401', async () => {
    const badVault = new Request('https://sync.example/sync/ab', {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000', Authorization: `Bearer ${VALID_TOKEN}` },
    });
    expect((await worker.fetch(badVault, env)).status).toBe(400);

    const noAuth = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000' },
    });
    expect((await worker.fetch(noAuth, env)).status).toBe(401);
  });

  it('supports PUT, GET, auth enforcement, and DELETE lifecycle', async () => {
    // PUT creates vault
    const putReq = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'PUT',
      headers: {
        Origin: 'http://localhost:8000',
        Authorization: `Bearer ${VALID_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ updatedAt: 12345, envelope: SAMPLE_ENVELOPE }),
    });
    const putRes = await worker.fetch(putReq, env);
    expect(putRes.status).toBe(200);

    // GET with matching token succeeds
    const getOk = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'GET',
      headers: { Origin: 'http://localhost:8000', Authorization: `Bearer ${VALID_TOKEN}` },
    });
    const getRes = await worker.fetch(getOk, env);
    expect(getRes.status).toBe(200);
    const body = await getRes.json();
    expect(body.updatedAt).toBe(12345);
    expect(body.envelope).toEqual(SAMPLE_ENVELOPE);

    // GET / PUT / DELETE with wrong token return 401
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const badReq = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
        method,
        headers: { Origin: 'http://localhost:8000', Authorization: `Bearer ${OTHER_TOKEN}` },
        body:
          method === 'PUT'
            ? JSON.stringify({ updatedAt: 99, envelope: SAMPLE_ENVELOPE })
            : undefined,
      });
      expect((await worker.fetch(badReq, env)).status).toBe(401);
    }

    // DELETE with matching token succeeds, then GET returns 404
    const delReq = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'DELETE',
      headers: { Origin: 'http://localhost:8000', Authorization: `Bearer ${VALID_TOKEN}` },
    });
    expect((await worker.fetch(delReq, env)).status).toBe(200);
    expect((await worker.fetch(getOk, env)).status).toBe(404);
  });

  it('returns 413 for payloads over 512 KB and 429 when rate limited', async () => {
    const bigCt = 'A'.repeat(520 * 1024);
    const bigReq = new Request(`https://sync.example/sync/${VALID_VAULT}`, {
      method: 'PUT',
      headers: {
        Origin: 'http://localhost:8000',
        Authorization: `Bearer ${VALID_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        updatedAt: 1,
        envelope: { ...SAMPLE_ENVELOPE, ct: bigCt },
      }),
    });
    expect((await worker.fetch(bigReq, env)).status).toBe(413);

    const limitedRes = await worker.fetch(
      new Request(`https://sync.example/sync/${VALID_VAULT}`, {
        method: 'GET',
        headers: { Origin: 'http://localhost:8000', Authorization: `Bearer ${VALID_TOKEN}` },
      }),
      { ...env, RATE_LIMITER: { limit: async () => ({ success: false }) } }
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get('Retry-After')).toBe('60');
  });
});
