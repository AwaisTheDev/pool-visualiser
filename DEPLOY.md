# Deploy: Vercel (frontend) + Render (backend)

Free-tier friendly setup. No VPS, no Cloudways, no custom server management.

## Before you start

1. Push this repo to **GitHub** (private is fine).
2. Have ready:
   - [Replicate](https://replicate.com) API token (`REPLICATE_API_TOKEN`)
   - [SendGrid](https://sendgrid.com) API key + verified sender (optional for quote emails)
   - A notification inbox (`NOTIFICATION_EMAIL`)

---

## Step 1 — Deploy backend on Render

1. Go to [render.com](https://render.com) → sign up → connect GitHub.
2. **New** → **Blueprint** → select this repo (uses `render.yaml`),  
   **or** **New** → **Web Service** → select repo and set:
   - **Root directory:** `backend`
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Plan:** Free
3. Add **Environment** variables:

   | Key | Value |
   |-----|--------|
   | `REPLICATE_API_TOKEN` | your Replicate token |
   | `SENDGRID_API_KEY` | your SendGrid key (optional) |
   | `NOTIFICATION_EMAIL` | e.g. `leads@yourbusiness.com.au` |
   | `FRONTEND_ORIGIN` | leave blank for now — set after Vercel deploy |
   | `APP_ENV` | `production` |
   | `ALLOW_VERCEL_PREVIEWS` | `1` (allows `*.vercel.app` preview URLs) |
   | `GENERATE_OUTPUT_RESOLUTION` | `1K` (faster; use `2K` for higher quality) |

4. Deploy. Copy your API URL, e.g. `https://pool-visualiser-api.onrender.com`.
5. Test: open `https://YOUR-API.onrender.com/api/health` → should show `{"status":"ok"}`.

**Free tier note:** Render sleeps after ~15 min idle. First request after sleep can take 30–60 seconds.

---

## Step 2 — Deploy frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → sign up → connect GitHub.
2. **Add New** → **Project** → import this repo.
3. Set:

   | Setting | Value |
   |---------|--------|
   | **Root Directory** | `frontend` |
   | **Framework Preset** | Vite |
   | **Build Command** | `npm run build` |
   | **Output Directory** | `dist` |

4. **Environment variables:**

   | Key | Value |
   |-----|--------|
   | `VITE_API_URL` | `https://YOUR-API.onrender.com` (no trailing slash) |
   | `VITE_APP_ENV` | `production` |

5. Deploy. Copy your Vercel URL, e.g. `https://pool-visualiser.vercel.app`.

---

## Step 3 — Link frontend ↔ backend (CORS)

1. In **Render** → your web service → **Environment**:
   - Set `FRONTEND_ORIGIN` to your Vercel URL, e.g. `https://pool-visualiser.vercel.app`
   - For multiple URLs (production + custom domain), comma-separate:
     `https://pool-visualiser.vercel.app,https://pools.yourbusiness.com.au`
2. **Save** → Render redeploys automatically.

---

## Step 4 — Smoke test

1. Open your Vercel URL.
2. Upload a pool photo → pick material + colour → **Create renovation preview**.
3. Submit the quote form (if SendGrid is configured).

If API calls fail with CORS errors, double-check `FRONTEND_ORIGIN` matches the exact browser URL (including `https://`).

---

## Custom domain (optional)

- **Vercel:** Project → Settings → Domains → add `pools.yourbusiness.com.au`
- **Render:** usually keep API on `*.onrender.com`; add that domain to `FRONTEND_ORIGIN` on Render after Vercel custom domain is live.

You do **not** need a custom domain on the API unless you want a branded API URL.

---

## Costs

| Service | Hosting | Usage |
|---------|---------|--------|
| Vercel | Free (hobby) | Static frontend |
| Render | Free (sleeps when idle) | Node API |
| Replicate | Pay per run | Each mask/generate call |
| SendGrid | Free tier available | Quote emails |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| API very slow on first request | Render free cold start — wait or upgrade to Starter ($7/mo) |
| CORS error in browser | Set `FRONTEND_ORIGIN` to exact Vercel URL |
| `REPLICATE_API_TOKEN_MISSING` | Add token in Render env vars |
| Generation timeout | Retry; consider `GENERATE_OUTPUT_RESOLUTION=1K` |
| Quote form fails | Set `SENDGRID_API_KEY`, `NOTIFICATION_EMAIL`, verify sender in SendGrid |

---

## Local dev (unchanged)

```bash
cd backend && npm install && cp .env.example .env   # add tokens
cd frontend && npm install && cp .env.example .env  # VITE_API_URL=http://localhost:3001

# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Open http://localhost:5173
