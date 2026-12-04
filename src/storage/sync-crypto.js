export const SYNC_PBKDF2_ITERATIONS = 210000;

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveAesKey(passphrase, saltBytes, iterations, usages) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto API is unavailable in this context.');
  }
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey('raw', enc.encode(passphrase), { name: 'PBKDF2' }, false, [
    'deriveKey',
  ]);
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export async function deriveAuthToken(vaultId, passphrase) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto API is unavailable in this context.');
  }
  const enc = new TextEncoder();
  const digest = await subtle.digest(
    'SHA-256',
    enc.encode(`focushub-auth-v1:${vaultId}:${passphrase}`)
  );
  return bytesToHex(new Uint8Array(digest));
}

export async function encryptSyncPayload(plainObj, passphrase) {
  if (typeof passphrase !== 'string' || !passphrase) {
    throw new Error('Passphrase is required for encryption.');
  }
  const cryptoApi = globalThis.crypto;
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt, SYNC_PBKDF2_ITERATIONS, ['encrypt']);

  const plaintext = new TextEncoder().encode(JSON.stringify(plainObj));
  const ciphertextBuf = await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

  return {
    v: 1,
    alg: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: SYNC_PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ciphertextBuf)),
  };
}

export async function decryptSyncPayload(envelope, passphrase) {
  if (!envelope || typeof envelope !== 'object' || envelope.v !== 1) {
    throw new Error('Invalid encrypted sync envelope.');
  }
  if (
    typeof envelope.salt !== 'string' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.ct !== 'string' ||
    !Number.isInteger(envelope.iter) ||
    envelope.iter <= 0
  ) {
    throw new Error('Incomplete encrypted sync envelope.');
  }
  if (typeof passphrase !== 'string' || !passphrase) {
    throw new Error('Passphrase is required for decryption.');
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const key = await deriveAesKey(passphrase, salt, envelope.iter, ['decrypt']);

  const decryptedBuf = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  const jsonText = new TextDecoder().decode(decryptedBuf);
  return JSON.parse(jsonText);
}

export function stripBinaryBackgrounds(stateObj) {
  const copy = structuredClone(stateObj);
  if (copy && typeof copy === 'object') {
    delete copy.customBgDataUrl;
    if (
      copy.background &&
      typeof copy.background === 'object' &&
      typeof copy.background.customUrl === 'string' &&
      copy.background.customUrl.startsWith('data:')
    ) {
      copy.background.customUrl = '';
    }
  }
  return copy;
}
