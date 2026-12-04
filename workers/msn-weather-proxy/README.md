# FocusHub MSN Weather Proxy (Cloudflare Worker)

MSN Weather's API (`https://api.msn.com/weather/overview`) restricts browser requests via CORS (`Access-Control-Allow-Origin: *.msn.com`). This lightweight Cloudflare Worker runs server-side on Cloudflare's free tier, normalizes the response to ~1 KB of JSON, caches it for 5 minutes (with coordinates rounded to 2 decimal places), enforces an `ALLOWED_ORIGINS` CORS allowlist, and applies per-IP rate limiting (30 requests/minute/IP via `RATE_LIMITER`).

## Deploy to Cloudflare Workers (Free Tier)

### Option A: Wrangler CLI (Recommended)

1. Configure your allowed origins in [`wrangler.toml`](./wrangler.toml) (`ALLOWED_ORIGINS`, comma-separated; includes `"null"` for `file://` pages, `http://localhost:8000`, `http://127.0.0.1:8000`, and `https://radunicula.github.io` by default).
2. Set the `MSN_API_KEY` secret and deploy:
   ```bash
   cd workers/msn-weather-proxy
   npx wrangler login
   npx wrangler secret put MSN_API_KEY
   # Paste MSN's public web key: j5i4gDqHL6nGYwx5wi5kRhXjtf2c5qgFX9fzfk0TOo
   npx wrangler deploy
   ```

> Rate limiting (30 req/min/IP via `[[ratelimits]]` in `wrangler.toml`) is configured automatically when deploying with Wrangler.

### Option B: Cloudflare Dashboard (No CLI required)

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and open **Workers & Pages**.
2. Click **Create** -> **Create Worker**, name it (e.g. `focushub-msn-weather`), and click **Deploy**.
3. Click **Edit code**, replace the default script with the contents of [`worker.js`](./worker.js), and click **Deploy**.
4. Open **Settings** -> **Variables and Secrets**:
   - Add a **Secret** named `MSN_API_KEY` (value: `j5i4gDqHL6nGYwx5wi5kRhXjtf2c5qgFX9fzfk0TOo`).
   - Add a **Variable** named `ALLOWED_ORIGINS` (e.g. `null,http://localhost:8000,https://<your-domain>`).
   - Note: Rate limiting (`RATE_LIMITER`) requires deploying with Wrangler and `wrangler.toml`.
5. Copy your Worker URL (e.g. `https://focushub-msn-weather.<your-subdomain>.workers.dev`).

## Quick Test

Test your deployed Worker with an allowed `Origin` header:

```bash
curl -H "Origin: http://localhost:8000" "https://<your-worker>.workers.dev/?lat=45.7974&lon=24.1519"
```

## Connect to FocusHub

- **Via the UI (recommended for local use):** Click the city name in FocusHub's top-right weather widget, paste your Worker URL into **MSN Weather Proxy (Cloudflare Worker)**, and click **Save**.
- **Via source code (recommended for GitHub Pages / multi-device use):** Set `DEFAULT_MSN_WEATHER_PROXY_URL` in `src/constants.js` to your Worker URL and run `npm run build` in the project root.
