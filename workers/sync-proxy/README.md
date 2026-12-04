# FocusHub E2E Cloud Sync Worker (Cloudflare Workers + KV)

This Worker stores **end-to-end encrypted** FocusHub snapshots in Cloudflare KV. Encryption (`AES-256-GCM` with `PBKDF2-SHA256`, 210,000 iterations) happens exclusively inside your browser — the Worker never receives your passphrase or plaintext data.

Authentication uses `Authorization: Bearer <token>`, where `<token>` is derived locally as `SHA-256("focushub-auth-v1:" + vaultId + ":" + passphrase)`. The Worker stores only `SHA-256(token)` alongside your encrypted ciphertext envelope.

## Setup & Deploy

1. Create a KV namespace:
   ```bash
   cd workers/sync-proxy
   npx wrangler login
   npx wrangler kv namespace create SYNC_KV
   ```
2. Copy the returned `id` into [`wrangler.toml`](./wrangler.toml) under `[[kv_namespaces]]`.
3. Update `ALLOWED_ORIGINS` in [`wrangler.toml`](./wrangler.toml) to include every origin where you host FocusHub (`null` covers `file://`, plus localhost / GitHub Pages / `chrome-extension://<id>` if needed).
4. Deploy:
   ```bash
   npx wrangler deploy
   ```

## Connect from FocusHub

Open **Backup & Sync** -> **E2E Cloud Sync (Cloudflare)**, enter your Worker URL (e.g. `https://focushub-sync.<subdomain>.workers.dev`), generate or enter a **Vault ID**, enter a strong **Encryption passphrase**, and click **Push now** (or enable auto-sync).
