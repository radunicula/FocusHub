# FocusHub MSN Weather Proxy (Cloudflare Worker)

MSN Weather's API (`https://api.msn.com/weather/overview`) restricts browser requests via CORS (`Access-Control-Allow-Origin: *.msn.com`). This lightweight Cloudflare Worker runs server-side on Cloudflare's free tier, normalizes the response to ~1 KB of JSON, caches it for 5 minutes, and adds `Access-Control-Allow-Origin: *` so FocusHub can fetch live MSN Weather data from `file://`, `localhost`, or GitHub Pages.

## Deploy to Cloudflare Workers (Free Tier)

### Option A: Cloudflare Dashboard (No CLI required)

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and open **Workers & Pages**.
2. Click **Create** -> **Create Worker**, name it (e.g. `focushub-msn-weather`), and click **Deploy**.
3. Click **Edit code**, replace the default script with the contents of [`worker.js`](./worker.js), and click **Deploy**.
4. Copy your Worker URL (e.g. `https://focushub-msn-weather.<your-subdomain>.workers.dev`).

### Option B: Wrangler CLI

```bash
cd workers/msn-weather-proxy
npx wrangler login
npx wrangler deploy
```

## Quick Test

Open or curl your deployed Worker URL with Sibiu's coordinates:

```text
https://<your-worker>.workers.dev/?lat=45.7974&lon=24.1519&units=C&days=5
```

## Connect to FocusHub

- **Via the UI (recommended for local use):** Click the city name in FocusHub's top-right weather widget, paste your Worker URL into **MSN Weather Proxy (Cloudflare Worker)**, and click **Save**.
- **Via source code (recommended for GitHub Pages / multi-device use):** Set `DEFAULT_MSN_WEATHER_PROXY_URL` in `src/constants.js` to your Worker URL and run `npm run build` in the project root.
