# Pool Visualiser

Upload a pool photo, pick a deck style, and get an AI renovation preview. Includes a quote request form.

**Flow:** Upload → Style & Generate → Result → Quote

## Quick start

```bash
# Backend
cd backend && npm install && cp .env.example .env
# Add REPLICATE_API_TOKEN, SENDGRID_API_KEY (optional), NOTIFICATION_EMAIL

# Frontend
cd frontend && npm install && cp .env.example .env

# Run (two terminals)
cd backend && npm run dev    # http://localhost:3001
cd frontend && npm run dev   # http://localhost:5173
```

## Deploy

**Live:** [pool-visualiser-olive.vercel.app](https://pool-visualiser-olive.vercel.app) · API: `pool-visualiser-api.onrender.com`

Step-by-step guide: **[DEPLOY.md](./DEPLOY.md)**  
`frontend/dist/` is not committed — Vercel builds from source.

## Project structure

```
frontend/src/
  api/           API client
  components/    Upload, Style, Generate, Result, Quote
  hooks/         Embed config, generation progress
  pages/         VisualiserPage (wizard orchestrator)
  utils/         Errors, generation limits
  constants.js   Shared constants

backend/src/
  config/        Environment
  middleware/    CORS, upload, rate limit, errors
  routes/        upload, generate, enquiry
  services/      image validation, AI generate, email
  utils/         Sharp, HEIC, cache, logging
```

## API

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/health` | GET | Health check |
| `/api/upload/validate` | POST | Validate uploaded image |
| `/api/generate` | POST | AI renovation preview |
| `/api/enquiry` | POST | Quote form → SendGrid |

## Embedding

```html
<script
  src="https://your-app.vercel.app/embed.js"
  data-notification-email="leads@yourbusiness.com.au"
  data-brand-color="#0ea5e9"
  data-company-name="Blue Lagoon Pools"
  data-logo-url="https://yourbusiness.com.au/logo.png"
  data-privacy-url="https://yourbusiness.com.au/privacy"
  data-max-generations="3">
</script>
```

## Tech stack

- **Frontend:** React 18, Vite, Tailwind
- **Backend:** Node.js, Express, Sharp, Replicate (Nano Banana Pro), SendGrid
