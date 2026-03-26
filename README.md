# Pool Visualiser

Web-based pool visualiser: upload a pool photo, select the deck area, choose a style, and get an AI-generated renovation preview. Lead capture form for quote requests.

## Quick start

```bash
# Backend
cd backend && npm install && cp .env.example .env
# Add REPLICATE_API_TOKEN, SENDGRID_API_KEY (optional), NOTIFICATION_EMAIL to .env

# Frontend
cd frontend && npm install

# Run (two terminals)
cd backend && npm run dev    # http://localhost:3001
cd frontend && npm run dev   # http://localhost:5173
```

Open http://localhost:5173 and go through: Upload → Select area (point tool) → Choose style → Generate → Get quote.

## Embedding

**Script tag (primary)**

```html
<script
  src="https://your-frontend.vercel.app/embed.js"
  data-notification-email="leads@yourbusiness.com.au"
  data-brand-color="#0ea5e9"
  data-company-name="Blue Lagoon Pools"
  data-logo-url="https://yourbusiness.com.au/logo.png"
  data-max-generations="3"
  data-form-webhook="https://your-crm.com/webhook">
</script>
```

**Iframe fallback**

```html
<iframe src="https://your-frontend.vercel.app" width="100%" height="800" frameborder="0"></iframe>
```

## Tech stack

- **Frontend:** React 18, Vite, Tailwind, Konva (selection canvas)
- **Backend:** Node.js, Express, Sharp, Replicate (SAM 2 / Nano Banana Pro), SendGrid

## Project structure

- `frontend/` — React app (5-step flow: Upload, Select area, Style, Generate, Quote)
- `backend/` — API: `/api/upload/validate`, `/api/mask`, `/api/generate`, `/api/enquiry`

See [PRD.md](./PRD.md) for full product and technical requirements.
