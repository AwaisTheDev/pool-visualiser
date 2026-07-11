# Pool Visualiser -- Product Requirements Document

> **Note (v2, July 2026):** The shipped product is a **3-step flow** (Upload → Style & Generate → Result).  
> Mask/selection (Konva, SAM) was removed. AI generation uses prompt-based deck renovation only.  
> For current architecture and deploy steps, see [README.md](./README.md) and [DEPLOY.md](./DEPLOY.md).

**Version:** 1.2 (historical spec; partially superseded)  
**Date:** February 2026  
**Status:** v2 in production

---

## 1. Overview

A web-based pool visualiser tool that allows homeowners to upload a photo of their existing pool, select and mask the deck area, and receive an AI-generated preview of what their renovation could look like. After viewing the result, users complete a contact form to request a quote.

The tool is designed as a lead generation asset, embeddable on any pool renovation company's website via script tag or iframe.

---

## 2. Objectives

- Generate qualified renovation leads by giving users a personalised, visual experience before committing to an enquiry
- Deliver accurate AI image previews that only modify the user-selected pool/deck area
- Provide a lightweight embeddable widget that any pool renovation business can add to their website
- Capture structured lead data (name, contact, selected style) with every form submission

---

## 3. User Personas

**Persona 1: The Renovating Homeowner**
Age 35-60, owns a home with an ageing pool, browsing options before committing to a tradesperson. Wants to visualise the end result before spending money. Not particularly tech-savvy. Will abandon quickly if the tool is confusing or the result looks fake.

**Persona 2: The Business Operator**
A pool renovation company embedding this tool on their website. Cares about lead quality and form submissions. Does not want to manage complex infrastructure. Needs simple configuration (email destination, brand colour).

---

## 4. User Stories

- As a homeowner, I want to upload a photo of my pool so I can see how it will look after renovation.
- As a homeowner, I want to mark the deck area myself so the AI knows exactly what to change.
- As a homeowner, I want the AI to only modify the area I selected so the rest of the photo looks realistic.
- As a homeowner, I want to see a before/after comparison so I can assess the difference.
- As a homeowner, I want to regenerate the image if the result isn't right.
- As a homeowner, I want to download or share my generated preview.
- As a homeowner, I want to resume my session if I accidentally refresh the page.
- As a homeowner, I want to submit my contact details after generating so I can request a quote.
- As an operator, I want the tool embedded on my website without disrupting my existing design.
- As an operator, I want lead enquiries delivered to my email automatically with the generated image attached.

---

## 5. Functional Requirements

### 5.1 Step Navigation

The tool is a linear 5-step flow with a visible progress indicator at the top.

```
[ 1. Upload ] > [ 2. Select Area ] > [ 3. Choose Style ] > [ 4. Generate ] > [ 5. Get Quote ]
```

- Each step shows a Back button (except Step 1)
- Navigating back from Generate to Choose Style preserves the existing mask -- no reselection needed
- Navigating back from Generate to Select Area clears the generated image from both state and sessionStorage
- If a user navigates back from Results after using a generation credit, show a warning: "Going back will use another preview when you regenerate."
- Active step is highlighted, completed steps are marked with a tick

### 5.2 Image Upload

- Accept JPG, PNG, and HEIC/HEIF (convert HEIC to PNG server-side on upload)
- Reject files above 10MB
- Validate minimum resolution of 800x600px using Sharp
- Run the following quality checks and warn (not block) the user:
  - **Blur detection:** Laplacian variance check -- warn if image is too blurry for accurate generation
  - **Brightness check:** Warn if image is significantly underexposed or overexposed
  - **Pool visibility check:** Warn if the pool/deck area appears to occupy less than 20% of the frame
- Display privacy notice below upload zone: "Your photo is used only to generate your preview and is not stored after your session."
- Show upload preview before proceeding to selection step
- All upload errors are listed in Section 6

### 5.3 Pool Area Selection (Masking)

This is the most critical step. The user identifies the pool deck area using one of three tools. The resulting selection is sent to SAM 2 for refinement before generation.

**Tool Switcher UI**
Three icon buttons displayed above the image. Default is Point on load. Switching tools clears the current selection with a confirmation prompt if work exists.

```
[ • Point ]  [ ⬤ Brush ]  [ ⬡ Lasso ]
```

**Tool 1: Point Prompting (Default)**
- User taps/clicks on the deck area to place positive points (green dot)
- Long press or toggle to place negative/exclusion points (red dot)
- After each point, SAM 2 runs and displays a live semi-transparent blue overlay showing the detected area
- Minimum 1 point to proceed, maximum 5 points
- Best for: standard pool photos with a clearly visible deck

**Tool 2: Brush**
- Circular brush paints the mask area with a semi-transparent red overlay
- Three preset brush sizes: Small / Medium / Large
- Erase toggle to remove overpainted areas
- Clear button to reset
- Best for: complex deck shapes or photos where Point tool misidentifies areas

**Tool 3: Lasso**
- User taps to place anchor points forming a freehand polygon
- Double tap or tap first point to close the shape
- Closed shape fills with semi-transparent overlay
- Anchor points can be moved after closing
- Clear button to reset
- Best for: precise control over irregular pool shapes

**Mobile Touch Behaviour**
- Point tool: single tap to place point, long press for negative/exclusion point
- Brush tool: finger drag to paint, two-finger pinch to zoom before painting
- Lasso tool: tap to place anchors, double tap to close
- Canvas scales correctly to mobile viewport without overflow

**Selection Confirmation Screen**
After finalising selection, show a confirmation screen with the masked area highlighted before proceeding to style selection. This prevents wasted API calls from bad masks.

### 5.4 Masking Pipeline (Backend)

```
User finalises selection
        |
        v
Frontend sends image + selection data (points / brush strokes / polygon)
        |
        v
Run mask integrity check -- see Section 5.6 for thresholds
  -- Fail: return specific error, prompt user to reselect
        |
        v
Send image + points to SAM 2 via Replicate API
        |
        v
SAM 2 returns binary mask PNG
        |
        v
Refine mask with Sharp:
  - Morphological dilation (expand 5--10px to capture edges)
  - Gaussian blur on mask edges (feathering for natural blend)
  - Remove small disconnected regions
        |
        v
Refined mask stored in session for generation step
```

### 5.5 Style Selection

Displayed after mask confirmation. Kept intentionally minimal.

**Deck Surface Material (select one)**
Exposed Aggregate, Brushed Concrete, Travertine Pavers, Timber Decking, Porcelain Pavers, Pebblecrete, Sandstone Pavers

**Deck Colour (select one)**
Charcoal, Sandstone, Slate Grey, Cream White, Terracotta, Graphite, Natural Tan, Pearl White

### 5.6 AI Image Generation & Validation

**Generation**
- Backend sends original image + refined mask + style prompt to OpenAI gpt-image-1 (inpainting mode)
- Prompt is constructed server-side from the user's material and colour selections
- Image and mask resized to 1024x1024 before every API call (see Section 10)
- Output size set to `1024x1024`
- Show loading state with progress indicator (estimated 15--30 seconds)

**Prompt Construction**
```javascript
function buildPrompt(material, colour) {
  return `
    Renovate only the pool deck surface within the masked area.
    Apply a ${colour} ${material} to the pool surround and coping.
    Preserve all other elements exactly: water, sky, garden, fencing, furniture, shadows.
    Photorealistic. Australian residential backyard. No cartoon or illustration style.
  `.trim();
}
```

**Validation Checks**

Three automated checks run server-side on every generation. All error messages are in Section 6.

| Check | When | Condition | Action |
|---|---|---|---|
| Mask integrity | Pre-generation | Coverage <5% or >60% of image pixels | Block, prompt reselection |
| Output sanity | Post-generation | Dimensions mismatch or file <50KB | Retry once (5xx only) |
| Pixel diff / mask bleed | Post-generation | >5% of outside-mask pixels changed by >30 RGB units | Silent auto-retry once |

**Retry Rules**
- API 5xx errors: retry once automatically
- Timeouts or rate limit errors (429): do not retry, show error immediately and prompt user to try again
- Mask bleed: auto-retry once silently, then show result regardless
- Maximum one auto-retry per generation attempt under any condition

### 5.7 Results View

- Side-by-side before/after comparison
- Thumbs up / thumbs down feedback (no rating scale)
  - Thumbs down optionally surfaces a one-line reason field
- "Try a Different Style" button -- returns to Style Selection, preserves mask
- "Download Image" button -- saves before/after as a single PNG with operator watermark
- "Share" button using Web Share API (native share sheet on mobile)
- "Request a Quote" CTA button

### 5.8 Lead Capture Form

- Fields: Full Name, Email, Phone, Postcode, Optional Message
- Pre-populated read-only field showing selected style (e.g. "Charcoal Exposed Aggregate")
- Required consent checkbox: "I agree to my photo and contact details being used to process my renovation enquiry."
- Small text below form linking to the operator's privacy policy
- On submit: send email notification to operator via SendGrid or Nodemailer
- Optional: webhook payload to CRM
- Show success confirmation message after submission

**Operator Email Template**
- Customer name, email, phone, and postcode
- Selected style (material + colour)
- Generated image as an inline thumbnail
- Submission timestamp
- Reply-to header set to the customer's email

### 5.9 Session Persistence

- Store upload image, mask, style selection, and generated result in `sessionStorage`
- On page load, check for an existing session and offer to resume: "Welcome back -- continue where you left off?"
- When the user navigates back from Results and the generated image is cleared from state, also clear the generated result from sessionStorage to prevent stale resume state
- Clear all session data on successful form submission

### 5.10 Embedding

**Script Tag (Primary)**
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

The embed.js script mounts the React app into a `<div id="pool-visualiser">` injected into the host page. CSS is scoped to avoid conflicts with the parent site.

**Operator Configuration Attributes**
| Attribute | Purpose | Default |
|---|---|---|
| `data-notification-email` | Where leads are sent | Required |
| `data-brand-color` | CTA button + accent colour | `#0ea5e9` |
| `data-company-name` | Shown in form header + email | Required |
| `data-logo-url` | Logo shown in tool header | None |
| `data-max-generations` | Session generation limit override | `3` |
| `data-form-webhook` | CRM webhook URL for lead data | None |

**Iframe Fallback**
```html
<iframe
  src="https://your-frontend.vercel.app"
  width="100%"
  height="800px"
  frameborder="0">
</iframe>
```

---

## 6. Error States

Single source of truth for all user-facing error messages. All messages must be non-technical and actionable.

| Scenario | User Message | Action |
|---|---|---|
| Wrong file format | "Please upload a JPG or PNG photo." | Block upload |
| File too large | "Your photo is too large. Please use an image under 10MB." | Block upload |
| Resolution too low | "Your photo is too low quality. Please use a clearer image." | Block upload |
| Image too blurry | "Your photo looks a bit blurry -- results may not be accurate. Continue anyway or upload a clearer photo." | Warn, allow proceed |
| Image too dark/bright | "Your photo lighting may affect results. Continue anyway or try a better-lit photo." | Warn, allow proceed |
| Mask too small | "Your selection looks a bit small -- try clicking a few more points on the deck area." | Block generation |
| Mask too large | "It looks like too much is selected. Try being more precise around the deck." | Block generation |
| Mask bleed detected | "The result didn't look quite right -- we've retried automatically." | Silent retry |
| API 5xx error | "Something went wrong on our end. Please try again." | Retry once |
| Timeout / rate limit | "Our image generator is busy. Please wait a moment and try again." | No retry, user retries manually |
| Form submission failure | "Your enquiry didn't send. Please call us on [phone] or try again." | Show error |
| Session limit reached | "You've used your free previews. Submit your details to unlock more." | Prompt lead form |

---

## 7. Non-Functional Requirements

- **Performance:** AI generation response under 30 seconds; page load under 3 seconds
- **Mobile Responsive:** Must work on iOS Safari and Android Chrome. Selection tools adapted for touch input.
- **Security:** OpenAI and Replicate API keys stored server-side only, never exposed to frontend
- **Privacy:** Uploaded images stored in memory for session duration only, not persisted. Compliant with Australian Privacy Act 1988.
- **Accessibility:** WCAG 2.1 AA colour contrast and keyboard navigation
- **Scalability:** Backend API stateless, deployable to Railway, Render, or AWS

---

## 8. Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React 18 + Vite | Fast dev, easy embedding |
| Canvas / Selection Tools | Konva.js + react-konva | Handles brush, lasso, point overlays |
| Styling | Tailwind CSS | Utility-first, easy theming |
| Backend API | Node.js + Express | Lightweight, familiar |
| Image Processing | Sharp | Resize, validate, mask refinement |
| Pixel Diff | Jimp | Per-pixel comparison for bleed detection |
| Pool Masking | SAM 2 via Replicate API | Accurate segmentation without self-hosting |
| AI Generation | OpenAI gpt-image-1 (inpainting) | Best quality for masked image editing |
| Email | SendGrid or Nodemailer | Lead delivery to operator |
| Analytics | PostHog | Event tracking, free tier, open source |
| Frontend Hosting | Vercel | Simple, fast |
| Backend Hosting | Railway | Simple Node.js deployment |

---

## 9. Technical Architecture & Folder Structure

### Application Structure

```
pool-visualiser/
├── frontend/                  # React + Vite app
└── backend/                   # Node.js + Express API
```

### Frontend

```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── Upload/
│   │   │   └── ImageUpload.jsx
│   │   ├── Selection/
│   │   │   ├── SelectionCanvas.jsx
│   │   │   ├── PointTool.jsx
│   │   │   ├── BrushTool.jsx
│   │   │   └── LassoTool.jsx
│   │   ├── StylePicker/
│   │   │   └── StylePicker.jsx
│   │   ├── Results/
│   │   │   ├── BeforeAfter.jsx
│   │   │   └── FeedbackButtons.jsx
│   │   └── LeadForm/
│   │       └── QuoteForm.jsx
│   ├── pages/
│   │   └── VisualiserPage.jsx
│   ├── hooks/
│   │   ├── useImageUpload.js
│   │   ├── useSelection.js
│   │   └── useGeneration.js
│   ├── utils/
│   │   ├── canvasHelpers.js
│   │   ├── sessionStorage.js
│   │   └── sessionLimit.js
│   ├── api/
│   │   └── visualiser.js
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
├── tailwind.config.js
└── .env
```

### Backend

```
backend/
├── src/
│   ├── routes/
│   │   ├── mask.js
│   │   ├── generate.js
│   │   └── enquiry.js
│   ├── services/
│   │   ├── maskService.js
│   │   ├── generateService.js
│   │   ├── validationService.js
│   │   └── emailService.js
│   ├── middleware/
│   │   ├── upload.js
│   │   └── rateLimit.js
│   ├── utils/
│   │   ├── imagePrep.js
│   │   ├── heicConverter.js
│   │   ├── cacheHelper.js
│   │   └── logger.js
│   └── app.js
├── server.js
├── .env
└── .env.example
```

### API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/mask` | Accepts image + selection data, returns refined mask PNG |
| POST | `/api/generate` | Accepts image + mask + style, returns generated image |
| POST | `/api/enquiry` | Accepts lead form data, sends email to operator |

### Environment Variables

**Frontend `.env`**
```
VITE_API_URL=http://localhost:3001
```

**Backend `.env`**
```
PORT=3001
OPENAI_API_KEY=sk-...
REPLICATE_API_TOKEN=r8_...
SENDGRID_API_KEY=SG...
NOTIFICATION_EMAIL=leads@yourbusiness.com.au
FRONTEND_ORIGIN=https://your-frontend.vercel.app
```

### Local Development Setup

```bash
git clone https://github.com/yourname/pool-visualiser.git

cd frontend && npm install
cd ../backend && npm install

cp backend/.env.example backend/.env
# Add API keys to backend/.env

# Run in separate terminals
cd frontend && npm run dev       # http://localhost:5173
cd backend && npm run dev        # http://localhost:3001
```

---

## 10. Cost Optimisation

### API Cost Breakdown

| API | Purpose | Estimated Cost |
|---|---|---|
| Replicate (SAM 2) | Pool mask generation | ~$0.003 per run |
| OpenAI gpt-image-1 | Image inpainting | ~$0.04--$0.08 per image |

OpenAI accounts for 95% of total API spend.

### Optimisation Strategies

**1. Block bad generations before they hit OpenAI**
Mask integrity check (5%--60% coverage) runs before every API call. Require explicit user confirmation on the selection screen. Eliminates ~15--20% of wasted calls.

**2. Resize images to 1024x1024 before sending**
Resize both image and mask with Sharp before every API call. Reduces per-call cost by up to 40% for large phone uploads.

```javascript
async function prepareImage(imageBuffer) {
  return await sharp(imageBuffer)
    .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
}
```

**3. Session rate limit of 3 generations**
Configurable via `data-max-generations` embed attribute (default: 3). After limit is reached, prompt lead form. Reduces average generations per session to ~1.8.

**4. Use 1024x1024 output size only**
Always pass `size: '1024x1024'` to the OpenAI API. Larger sizes cost ~2x more and are unnecessary for web preview.

**5. Single retry cap**
Maximum one auto-retry per generation under any condition. Never retry on timeout or rate limit (429) errors.

**6. Cache identical requests**
Hash `MD5(imageBuffer + material + colour)` and cache results for 1 hour. Eliminates redundant calls during development and testing.

**7. Monitor spend**
Set hard spend cap and alerts at 50% and 80% of monthly budget in the OpenAI dashboard.

### Cost Projections

| Scenario | Generations/Day | Monthly (Unoptimised) | Monthly (Optimised) |
|---|---|---|---|
| Low traffic | 20 | ~$48 | ~$20 |
| Medium traffic | 100 | ~$180 | ~$60 |
| High traffic | 500 | ~$900 | ~$250 |

---

## 11. Success Metrics

### Image Generation Quality

| Metric | Target |
|---|---|
| Mask integrity pass rate | >95% of submissions |
| Mask bleed rate | <5% of outside pixels changed |
| API success rate | >90% |
| User thumbs up rate | >70% of rated generations |
| Average regeneration count per session | <1.3 |

### Business / Lead Performance

| Metric | Target |
|---|---|
| Tool completion rate (upload to results) | >60% |
| Results to form conversion rate | >25% |
| Form submission rate (of completions) | >20% |
| Average generation time | <20 seconds |

### Analytics Events (PostHog)

| Event | Properties to Include |
|---|---|
| `image_uploaded` | file type, resolution |
| `selection_confirmed` | tool used, mask coverage % |
| `generation_started` | style selection |
| `generation_completed` | generation time, thumbs up/down |
| `regeneration_triggered` | retry count |
| `form_opened` | -- |
| `form_submitted` | postcode (no PII) |

---

## 12. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| AI modifies areas outside mask | High | SAM 2 masking + pixel diff check + auto-retry |
| Poor image quality from upload | Medium | Client-side validation with specific error messages |
| HEIC upload from iPhone users | High | Server-side HEIC to PNG conversion via heicConverter.js |
| SAM 2 misidentifies deck area | Medium | User confirmation screen + fallback to brush/lasso tools |
| OpenAI rate limits or downtime | Low | Single retry for 5xx, immediate fail for 429/timeout |
| Embed CSS conflicts with parent site | Medium | Scoped CSS / Shadow DOM for script embed |
| Touch usability on mobile | Medium | Touch-optimised canvas tools, tested on iOS + Android |
| Privacy Act non-compliance | Medium | Consent checkbox, session-only image storage, privacy notice at upload |

---

## 13. Timeline (4--5 Weeks Solo Dev)

| Week | Milestone |
|---|---|
| Week 1 | Project setup, image upload, Sharp validation, HEIC conversion, 5-step navigation UI |
| Week 2 | Canvas selection tools (Point, Brush, Lasso) with touch support and overlay previews |
| Week 3 | SAM 2 masking pipeline, mask refinement, OpenAI inpainting integration |
| Week 4 | Validation layer, results view, before/after comparison, download/share, session persistence |
| Week 5 | Lead capture form, consent, email template, embedding, PostHog analytics, mobile QA, deployment |

---

## 14. Out of Scope (V1)

- User accounts or saved designs
- Multiple image uploads per session
- Admin dashboard for operators
- CRM integration beyond basic webhook
- Video previews or 3D rendering
- Payment or quoting functionality