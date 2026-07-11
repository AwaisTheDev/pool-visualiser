# Deployment guide — step by step

Deploy **Pool Visualiser** with:

- **Frontend** → [Vercel](https://vercel.com) (free)
- **Backend** → [Render](https://render.com) (free tier)

Your code is already on GitHub: `AwaisTheDev/pool-visualiser`

---

## Checklist (print this)

- [ ] Replicate API token
- [ ] Backend deployed on Render
- [ ] `/api/health` returns OK
- [ ] Frontend deployed on Vercel
- [ ] `VITE_API_URL` points to Render
- [ ] `FRONTEND_ORIGIN` set on Render
- [ ] Upload → generate → result works live
- [ ] (Optional) SendGrid for quote emails

---

# Part 0 — Get your API keys (15 min)

## A. Replicate (required for AI previews)

1. Go to [replicate.com](https://replicate.com) and create an account.
2. Open **Account** → **API tokens** (or [replicate.com/account/api-tokens](https://replicate.com/account/api-tokens)).
3. Click **Create token**.
4. Copy the token — it starts with `r8_...`
5. Save it somewhere safe. You will paste it into Render as `REPLICATE_API_TOKEN`.

> Replicate charges per generation. Hosting is free; AI usage is not.

## B. SendGrid (optional — quote form emails)

Skip this if you only want previews working for now.

1. Go to [sendgrid.com](https://sendgrid.com) and sign up.
2. **Settings** → **API Keys** → **Create API Key** (Full Access or Restricted with Mail Send).
3. Copy the key — it starts with `SG.`
4. **Settings** → **Sender Authentication** → verify a sender email or domain.
5. Save:
   - `SENDGRID_API_KEY` = your key
   - `NOTIFICATION_EMAIL` = inbox where leads should arrive (e.g. `leads@yourbusiness.com.au`)

---

# Part 1 — Deploy backend on Render

## Step 1.1 — Create Render account

1. Open [render.com](https://render.com)
2. Click **Get Started** (or **Sign Up**)
3. Choose **Sign up with GitHub**
4. Authorize Render to access your GitHub account

## Step 1.2 — Create the web service

**Option A — Blueprint (recommended, uses `render.yaml` in repo)**

1. In Render dashboard, click **New +**
2. Click **Blueprint**
3. Connect repository **`pool-visualiser`** if asked
4. Render reads `render.yaml` and creates a service named **`pool-visualiser-api`**
5. Click **Apply**

**Option B — Manual web service**

1. Click **New +** → **Web Service**
2. Find and select repo **`AwaisTheDev/pool-visualiser`**
3. Fill in:

   | Field | Value |
   |-------|--------|
   | **Name** | `pool-visualiser-api` (any name is fine) |
   | **Region** | closest to your users (e.g. Singapore) |
   | **Branch** | `main` |
   | **Root Directory** | `backend` |
   | **Runtime** | **Node** |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Instance Type** | **Free** |

4. Click **Create Web Service**

## Step 1.3 — Add environment variables

1. Open your service in Render
2. Left sidebar → **Environment**
3. Click **Add Environment Variable** for each row below:

   | Key | Value | Required? |
   |-----|--------|-----------|
   | `REPLICATE_API_TOKEN` | `r8_...` from Part 0 | **Yes** |
   | `APP_ENV` | `production` | Yes |
   | `ALLOW_VERCEL_PREVIEWS` | `1` | Yes |
   | `GENERATE_OUTPUT_RESOLUTION` | `1K` | Yes (faster) |
   | `NOTIFICATION_EMAIL` | your lead inbox | For quotes |
   | `SENDGRID_API_KEY` | `SG....` | For quotes |
   | `FRONTEND_ORIGIN` | *leave empty for now* | Set in Part 3 |

   These are often set automatically by Blueprint — verify they exist:
   - `NODE_ENV` = `production`

4. Click **Save Changes**
5. Render will **redeploy** (wait 2–5 minutes)

## Step 1.4 — Copy your backend URL

1. At the top of the service page, copy the URL, e.g.  
   `https://pool-visualiser-api.onrender.com`
2. **No trailing slash** — save this as **BACKEND_URL**

## Step 1.5 — Test backend

1. Open in browser:  
   `https://YOUR-BACKEND-URL.onrender.com/api/health`
2. You should see:

   ```json
   {"status":"ok"}
   ```

3. If you see an error or “Application failed to respond”:
   - Wait 1–2 min (first deploy can be slow)
   - Render → **Logs** tab → check for build/runtime errors
   - Common fix: wrong **Root Directory** (must be `backend`)

> **Free tier:** service sleeps after ~15 min idle. First request after sleep may take **30–60 seconds**.

---

# Part 2 — Deploy frontend on Vercel

## Step 2.1 — Create Vercel account

1. Open [vercel.com](https://vercel.com)
2. **Sign Up** → **Continue with GitHub**
3. Authorize Vercel

## Step 2.2 — Import project

1. Click **Add New…** → **Project**
2. Find **`pool-visualiser`** in the list → **Import**
3. Configure:

   | Field | Value |
   |-------|--------|
   | **Framework Preset** | Vite |
   | **Root Directory** | Click **Edit** → set to `frontend` |
   | **Build Command** | `npm run build` |
   | **Output Directory** | `dist` |
   | **Install Command** | `npm install` (default) |

## Step 2.3 — Environment variables (before first deploy)

Expand **Environment Variables** and add:

| Key | Value | Environments |
|-----|--------|--------------|
| `VITE_API_URL` | `https://YOUR-BACKEND-URL.onrender.com` | Production, Preview, Development |
| `VITE_APP_ENV` | `production` | Production |

Replace `YOUR-BACKEND-URL` with the URL from Part 1. **No trailing slash.**

Example:
```
VITE_API_URL=https://pool-visualiser-api.onrender.com
```

## Step 2.4 — Deploy

1. Click **Deploy**
2. Wait for build to finish (usually 1–3 min)
3. Click **Visit** — copy your URL, e.g.  
   `https://pool-visualiser.vercel.app`
4. Save this as **FRONTEND_URL**

## Step 2.5 — Redeploy after env changes

If you change `VITE_API_URL` later, you **must redeploy**:

1. Vercel project → **Deployments**
2. Latest deployment → **⋯** → **Redeploy**

(Vite bakes env vars in at build time.)

---

# Part 3 — Connect frontend and backend (CORS)

The backend only accepts requests from URLs you allow.

## Step 3.1 — Set FRONTEND_ORIGIN on Render

1. Render → your **pool-visualiser-api** service → **Environment**
2. Set:

   ```
   FRONTEND_ORIGIN=https://YOUR-FRONTEND-URL.vercel.app
   ```

   Use your exact Vercel URL from Part 2 (include `https://`, no trailing slash).

3. **Multiple domains** (optional) — comma-separated:
   ```
   FRONTEND_ORIGIN=https://pool-visualiser.vercel.app,https://pools.yourbusiness.com.au
   ```

4. **Save Changes** → wait for redeploy

## Step 3.2 — Confirm ALLOW_VERCEL_PREVIEWS

Ensure this exists on Render:
```
ALLOW_VERCEL_PREVIEWS=1
```
This allows Vercel preview deploy URLs (`*.vercel.app`) during testing.

---

# Part 4 — Full smoke test

Do this on your **FRONTEND_URL** in the browser.

## Step 4.1 — Upload

1. Open the Vercel URL
2. Upload a pool photo (JPG/PNG, under 10MB)
3. You should land on **Style & Generate**

## Step 4.2 — Generate

1. Pick **deck material** and **colour**
2. Click **Create renovation preview**
3. Wait 15–60 seconds (longer if Render was sleeping)
4. You should see the **Before / After** result

If it fails, open browser **DevTools** → **Network** tab and check failed requests.

## Step 4.3 — Quote form (optional)

1. Click **Get a quote**
2. Fill the form and submit
3. Check `NOTIFICATION_EMAIL` inbox

Requires `SENDGRID_API_KEY` + verified sender in SendGrid.

---

# Part 5 — Auto-deploy on git push

After initial setup, both platforms redeploy when you push to `main`:

```bash
git add .
git commit -m "your message"
git push origin main
```

- **Render:** Dashboard → **Events** shows deploy progress
- **Vercel:** **Deployments** tab shows new build

---

# Part 6 — Custom domain (optional)

## Frontend on Vercel

1. Vercel project → **Settings** → **Domains**
2. Add e.g. `pools.yourbusiness.com.au`
3. Add the DNS records Vercel shows at your domain registrar
4. Update Render `FRONTEND_ORIGIN` to include the new domain
5. Redeploy Vercel if you changed env vars

## Backend

Usually keep `https://....onrender.com` — no custom domain needed.

---

# Troubleshooting

| Symptom | What to do |
|---------|------------|
| **CORS error** in browser console | Set `FRONTEND_ORIGIN` to exact URL in address bar |
| **`REPLICATE_API_TOKEN_MISSING`** | Add token in Render Environment, save, redeploy |
| **First request very slow (30–60s)** | Render free cold start — wait, or upgrade to Starter ($7/mo) |
| **Generate fails / 502** | Check Render Logs; retry; keep `GENERATE_OUTPUT_RESOLUTION=1K` |
| **Frontend still hits localhost** | Set `VITE_API_URL` on Vercel and **Redeploy** |
| **Quote form fails** | Set SendGrid key + `NOTIFICATION_EMAIL`; verify sender |
| **Build fails on Render** | Root Directory must be `backend`; Node 20+ |
| **Build fails on Vercel** | Root Directory must be `frontend` |

### Quick debug URLs

- Backend health: `https://YOUR-API.onrender.com/api/health`
- Frontend: your Vercel URL

---

# Costs (realistic)

| Service | Hosting | Notes |
|---------|---------|--------|
| Vercel | $0 hobby | Frontend static files |
| Render | $0 free | Sleeps when idle |
| Replicate | Pay per run | Each preview generation |
| SendGrid | Free tier | Limited emails/month |

---

# Local development (reference)

```bash
# Backend
cd backend && npm install && cp .env.example .env
# Edit .env: REPLICATE_API_TOKEN, etc.

# Frontend
cd frontend && npm install && cp .env.example .env
# VITE_API_URL=http://localhost:3001

# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Open http://localhost:5173

---

# Quick reference — all env vars

### Render (backend)

| Variable | Example |
|----------|---------|
| `REPLICATE_API_TOKEN` | `r8_abc...` |
| `FRONTEND_ORIGIN` | `https://pool-visualiser.vercel.app` |
| `NOTIFICATION_EMAIL` | `leads@yourbusiness.com.au` |
| `SENDGRID_API_KEY` | `SG....` |
| `APP_ENV` | `production` |
| `ALLOW_VERCEL_PREVIEWS` | `1` |
| `GENERATE_OUTPUT_RESOLUTION` | `1K` |

### Vercel (frontend)

| Variable | Example |
|----------|---------|
| `VITE_API_URL` | `https://pool-visualiser-api.onrender.com` |
| `VITE_APP_ENV` | `production` |
