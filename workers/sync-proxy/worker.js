const MAX_BODY_BYTES = 512 * 1024;
const VAULT_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const TOKEN_RE = /^[a-zA-Z0-9_-]{32,128}$/;

function resolveAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (origin === null) {
    return { allowed: env?.ALLOW_NO_ORIGIN === 'true', origin: null };
  }

  const allowedList = String(env?.ALLOWED_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (allowedList.includes(origin)) {
    return { allowed: true, origin };
  }

  return { allowed: false, origin: null };
}

function buildCorsHeaders(allowedOrigin) {
  if (!allowedOrigin) return {};
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(body, status = 200, corsHeaders = {}, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isValidEnvelope(envObj) {
  if (!envObj || typeof envObj !== 'object' || Array.isArray(envObj)) return false;
  return (
    envObj.v === 1 &&
    typeof envObj.salt === 'string' &&
    typeof envObj.iv === 'string' &&
    typeof envObj.ct === 'string' &&
    Number.isInteger(envObj.iter) &&
    envObj.iter > 0
  );
}

export default {
  async fetch(request, env) {
    const { allowed, origin } = resolveAllowedOrigin(request, env);
    if (!allowed) {
      return jsonResponse({ error: 'Origin not allowed' }, 403);
    }

    const corsHeaders = buildCorsHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (!['GET', 'PUT', 'DELETE'].includes(request.method)) {
      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    if (env?.RATE_LIMITER) {
      const { success } = await env.RATE_LIMITER.limit({
        key: request.headers.get('CF-Connecting-IP') || 'unknown',
      });
      if (!success) {
        return jsonResponse({ error: 'Too many requests' }, 429, corsHeaders, {
          'Retry-After': '60',
        });
      }
    }

    if (!env?.SYNC_KV) {
      return jsonResponse(
        { error: 'Worker misconfigured: SYNC_KV binding missing' },
        500,
        corsHeaders
      );
    }

    const url = new URL(request.url);
    const match = url.pathname.match(/^\/sync\/([^/]+)$/);
    const vaultId = match ? match[1] : '';
    if (!VAULT_ID_RE.test(vaultId)) {
      return jsonResponse({ error: 'Invalid or missing vault ID' }, 400, corsHeaders);
    }

    const authHeader = request.headers.get('Authorization') || '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/);
    const token = bearerMatch ? bearerMatch[1].trim() : '';
    if (!TOKEN_RE.test(token)) {
      return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
    }

    const authHash = await sha256Hex(token);
    const kvKey = `vault:${vaultId}`;

    try {
      const existing = await env.SYNC_KV.get(kvKey, 'json');

      if (request.method === 'GET') {
        if (!existing) {
          return jsonResponse({ error: 'Vault not found' }, 404, corsHeaders);
        }
        if (!constantTimeEqual(existing.authHash, authHash)) {
          return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
        }
        return jsonResponse(
          { updatedAt: existing.updatedAt, envelope: existing.envelope },
          200,
          corsHeaders
        );
      }

      if (request.method === 'DELETE') {
        if (!existing) {
          return jsonResponse({ error: 'Vault not found' }, 404, corsHeaders);
        }
        if (!constantTimeEqual(existing.authHash, authHash)) {
          return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
        }
        await env.SYNC_KV.delete(kvKey);
        return jsonResponse({ ok: true }, 200, corsHeaders);
      }

      // PUT /sync/:vaultId
      if (existing && !constantTimeEqual(existing.authHash, authHash)) {
        return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
      }

      const rawBytes = new Uint8Array(await request.arrayBuffer());
      if (rawBytes.byteLength > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large (max 512 KB)' }, 413, corsHeaders);
      }

      let payload;
      try {
        payload = JSON.parse(new TextDecoder().decode(rawBytes));
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
      }

      if (
        !payload ||
        typeof payload !== 'object' ||
        typeof payload.updatedAt !== 'number' ||
        !Number.isFinite(payload.updatedAt) ||
        !isValidEnvelope(payload.envelope)
      ) {
        return jsonResponse({ error: 'Invalid sync payload' }, 400, corsHeaders);
      }

      const record = {
        authHash,
        updatedAt: payload.updatedAt,
        envelope: payload.envelope,
      };
      await env.SYNC_KV.put(kvKey, JSON.stringify(record));
      return jsonResponse({ ok: true, updatedAt: record.updatedAt }, 200, corsHeaders);
    } catch (err) {
      console.error(JSON.stringify({ msg: 'sync_kv_error', error: String(err?.message || err) }));
      return jsonResponse({ error: 'Internal sync error' }, 500, corsHeaders);
    }
  },
};
