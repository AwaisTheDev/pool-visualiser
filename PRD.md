# Pool Visualiser — Product Requirements Document

**Version:** 2.0  
**Date:** July 2026  
**Status:** In production

See also: [README.md](./README.md) · [DEPLOY.md](./DEPLOY.md)

---

## 1. Overview

A web-based pool visualiser that lets homeowners upload a photo of their existing pool, choose a deck material and colour, and receive an AI-generated renovation preview. After viewing the result, they can submit a contact form to request a quote.

The tool is a lead-generation asset, embeddable on any pool renovation company's website via script tag.

**Flow:** Upload → Style & Generate → Result → Quote (modal)

---

## 2. Objectives

- Generate qualified renovation leads with a personalised visual experience before enquiry
- Deliver photorealistic AI previews of pool deck renovations using prompt-based generation
- Provide a lightweight embeddable widget with simple configuration (email, brand colour, logo)
- Capture structured lead data (name, contact, selected style) with every form submission via SendGrid

---

## 3. User Personas

**Renovating homeowner** — Age 35–60, owns a home with an ageing pool. Wants to visualise the end result before committing. Will abandon quickly if the tool is confusing or the result looks fake.

**Business operator** — A pool renovation company embedding this tool on their website. Cares about lead quality and form submissions. Needs simple configuration without managing infrastructure.

---

## 4. User Stories

- Upload a photo of my pool to see how it could look after renovation
- Pick a deck material and colour before generating
- See a before/after comparison to assess the difference
- Regenerate if the result is not right (within a generation limit)
- Download or share my generated preview
- Submit contact details after generating to request a quote
- Embed the tool on my website without disrupting my existing design
- Receive lead enquiries by email automatically with the generated image attached

---

## 5. Functional Requirements

### 5.1 Step navigation

Linear 3-step flow with a progress indicator:

```
[ 1. Upload ] > [ 2. Style & Generate ] > [ 3. Result ]
```

- Each step shows a Back button (except Step 1)
- Quote form opens in a modal from Step 2 (at limit) or Step 3
- Active step is highlighted; completed steps show a tick

### 5.2 Image upload

- Accept JPG, PNG, and HEIC/HEIF (convert HEIC to PNG server-side)
- Reject files above 10 MB
- Validate minimum resolution of 800×600 px using Sharp
- Quality warnings (non-blocking):
  - Blur detection (Laplacian variance)
  - Brightness (under/over exposure)
- Privacy notice: photo is used only to generate the preview and is not stored after the session

### 5.3 Style & generate

Combined step: material grid, colour picker, and generate action.

- Materials defined in `frontend/src/config/styleOptions.json` (e.g. exposed aggregate, travertine, timber)
- User must select material and colour before generating
- Generation limit enforced client-side via `sessionStorage` (default 3, configurable via embed)
- Loading overlay with progress estimate and rotating status messages during generation
- User can replace the uploaded image without leaving the step

### 5.4 AI generation

- **Model:** Replicate — Google Nano Banana Pro (prompt + image input, no mask)
- **Prompt:** Instructs the model to renovate only the pool deck/coping with the selected material and colour; preserve water, sky, garden, fencing, etc.
- **Output:** PNG; default resolution `1K` (configurable via `GENERATE_OUTPUT_RESOLUTION`)
- **Retry:** One automatic retry on transient API failures
- **Cache:** In-memory cache keyed by image + style to avoid duplicate API calls

### 5.5 Result

- Before/after comparison (upload preview vs generated image)
- Download generated image
- “Try another style” returns to Step 2 (same upload, new generation if under limit)
- “Get a quote” opens the quote modal

### 5.6 Quote form

- Fields: name, email, phone, optional message
- Sends to `/api/enquiry` with selected style and generated image attachment
- Backend delivers email via SendGrid to `NOTIFICATION_EMAIL` (or embed `data-notification-email`)
- On successful submit, generation counter resets so the user can start fresh

### 5.7 Embedding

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

| Attribute | Purpose | Default |
|-----------|---------|---------|
| `data-notification-email` | Lead destination email | Server `NOTIFICATION_EMAIL` |
| `data-brand-color` | Primary accent colour | `#0ea5e9` |
| `data-company-name` | Header title | Pool Renovation |
| `data-logo-url` | Logo above title | None |
| `data-privacy-url` | Link in upload privacy notice | None |
| `data-max-generations` | Max AI previews per session | `3` |

Lead delivery is email-only (SendGrid). There is no CRM webhook.

---

## 6. Technical Architecture

### 6.1 Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Image processing | Sharp, HEIC conversion |
| AI generation | Replicate (Nano Banana Pro) |
| Email | SendGrid |
| Deploy | Vercel (frontend) + Render (backend) |

No database, Redis, serverless functions, or canvas/masking libraries.

### 6.2 API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Health check |
| POST | `/api/upload/validate` | Validate uploaded image; return warnings |
| POST | `/api/generate` | AI renovation preview (image + material + colour) |
| POST | `/api/enquiry` | Quote form → SendGrid email |

### 6.3 Environment variables

**Backend (Render):**

- `REPLICATE_API_TOKEN` — Replicate API key
- `SENDGRID_API_KEY` — SendGrid API key (optional in dev)
- `NOTIFICATION_EMAIL` — Default lead recipient
- `FRONTEND_ORIGIN` — Allowed CORS origin
- `ALLOW_VERCEL_PREVIEWS` — Allow `*.vercel.app` origins when `1`
- `GENERATE_OUTPUT_RESOLUTION` — `1K`, `2K`, etc.

**Frontend (Vercel):**

- `VITE_API_URL` — Backend base URL
- `VITE_APP_ENV` — `production` / `development`

### 6.4 Project structure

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

---

## 7. Non-functional requirements

- **Performance:** Generation typically 30–90 s; UI shows loading state throughout
- **Rate limiting:** Backend rate limits on upload, generate, and enquiry routes
- **Privacy:** Images processed in memory; not persisted to disk or database
- **Mobile:** Responsive layout; upload from phone camera roll
- **Accessibility:** Semantic HTML, keyboard-accessible forms and buttons

---

## 8. Out of scope (v2)

The following were considered or specified in earlier versions and are **not** part of v2:

- Manual deck selection / masking (Konva canvas)
- SAM 2 segmentation via Replicate
- OpenAI gpt-image-1 inpainting with mask
- CRM webhook (`data-form-webhook`)
- Session resume via `sessionStorage` for upload/mask/result
- Cloudways / custom VPS deployment
- AWS Lambda
- Database (Redis, Postgres, etc.)

---

## 9. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| AI changes areas outside the deck | Prompt engineering; user can regenerate |
| Slow generation on free-tier Render | Default 1K resolution; loading UX with progress |
| API cost per generation | Client-side generation limit; in-memory cache |
| Poor upload quality | Non-blocking warnings at upload |

---

## 10. Success metrics

- Form submission rate (leads per session)
- Generation completion rate (started vs finished)
- Average generations before quote submission
- Upload abandonment vs style-step abandonment
