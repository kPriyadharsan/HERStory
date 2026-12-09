# OurStory Studio — Phased Implementation Plan (`IMPLEMENTATION_PLAN.md`)

**Version:** 1.0  
**Prerequisite:** Specification approved (`PRODUCT_SPEC.md` + `ARCHITECTURE.md`).  
**Constraint:** Plain JavaScript throughout (`client/` + `server/`); no TypeScript.

---

## Phase Overview

| Phase | Name | Primary Outcome |
|---|---|---|
| **Task 01** | Workspace Scaffold & Design System Foundation | Monorepo (`client/`, `server/`), Vite + Tailwind + Google Fonts, Obsidian/Gold design tokens, Express + Mongoose boilerplate |
| **Task 02** | Backend Auth, Experience Models & REST API | `User` & `Experience` schemas, JWT + bcrypt auth, Experience CRUD (1–10 chapters), slug validation, public endpoint |
| **Task 03** | Cloudinary Signed Upload & Media Pipeline | Signed upload signature endpoint, asset cleanup endpoint, browser direct uploader component, poster/video URL helpers |
| **Task 04** | Cinematic Experience Engine (Core Viewer) | `ExperienceRenderer`, `LoadingCurtain`, `PersistentNavbar`, `HeroAccordionBands`, `ChapterStage`, `ChapterGalleryModal`, `EndCardStage`, `AudioController` |
| **Task 05** | Signature GSAP Transitions, Petals & Spatial Callouts | `TransitionDirector` (all 6 signature transitions + crossfade), `PetalCanvas`, `SpatialCalloutLayer`, reduced-motion & mobile gestures |
| **Task 06** | Creator Dashboard & OurStory Studio Editor | Auth pages, Multi-Experience Dashboard, Studio Editor (1–10 chapter drag-reorder, branding/theme/effects/music/ending editors, live preview) |
| **Task 07** | Public Sharing, QA, Performance & Deployment | `/s/:slug` public route, optional passcode gate, OG metadata, responsive/mobile video polish, Vercel & Render deployment configs |

---

## Detailed Task Breakdown

### Task 01 — Workspace Scaffold & Design System Foundation
- **Goal:** Initialize the repository, tooling, and editorial base styling without TypeScript.
- **Deliverables:**
  - Initialize Git + `.gitignore` (node_modules, `.env`, `dist`).
  - Scaffold `server/` (`npm init`, Express, Mongoose, dotenv, cors, helmet, nodemon).
  - Scaffold `client/` (`npm create vite@latest` React JavaScript template, Tailwind CSS, `react-router-dom`, `gsap`, `lucide-react`).
  - Configure `client/index.html` with Google Fonts (`Anton`, `Oswald`, `Cormorant Garamond`, `Inter`).
  - Define base CSS tokens in `client/src/styles/index.css` (`#080808`, `#0D0D0F`, `#F5E027`, `#F5F3EE`, `#8E8C88`).
  - Add `/api/health` endpoint and verify frontend-to-backend local proxy/connectivity.
- **Acceptance Criteria:** Both `client` and `server` boot cleanly locally; `/api/health` returns `200 OK`; base editorial fonts and obsidian theme render.

### Task 02 — Backend Auth, Experience Models & REST API
- **Goal:** Build the persistent data layer and authenticated API.
- **Deliverables:**
  - `server/src/models/User.js` and `server/src/models/Experience.js` (with `1 <= chapters.length <= 10` validation, theme/branding/effects/audio/ending subdocuments).
  - `server/src/utils/defaultExperience.js` generating a clean, customizable 5-chapter starter experience (neutral editorial prompts, zero hardcoded personal content).
  - `server/src/controllers/authController.js` (`register`, `login`, `me`) using `bcryptjs` and `jsonwebtoken`.
  - `server/src/controllers/experienceController.js` (`list`, `create`, `getById`, `update`, `publishToggle`, `duplicate`, `remove`) with strict `ownerId` checks and unique slug enforcement.
  - `server/src/controllers/publicController.js` (`getBySlug`, `unlockPasscode`) returning only published experiences and stripping sensitive fields.
  - Rate limiting on auth and passcode endpoints.
- **Acceptance Criteria:** Creator can register, log in, create multiple experiences, update 1–10 chapters, publish, and fetch published JSON via `/api/public/experiences/:slug`.

### Task 03 — Cloudinary Signed Upload & Media Pipeline
- **Goal:** Enable reliable browser-to-Cloudinary uploads for photos, looping videos, galleries, and background music.
- **Deliverables:**
  - `server/src/config/cloudinary.js` and `server/src/controllers/mediaController.js` (`createUploadSignature`, `deleteAsset`).
  - `client/src/utils/cloudinaryUrl.js` deriving optimized video streams (`f_auto,q_auto`), chapter image sizing, and video poster frames (`so_0,f_jpg`).
  - `client/src/studio/MediaUploader.jsx` supporting drag-and-drop upload, upload progress bar, file-type/size validation, preview thumbnail/player, and replace/remove actions.
- **Acceptance Criteria:** Creator uploads an image, an `.mp4` video, gallery items, and an `.mp3` track directly from browser to Cloudinary; URLs and `publicId`s persist in MongoDB; asset deletion removes the asset from Cloudinary.

### Task 04 — Cinematic Experience Engine (Core Viewer)
- **Goal:** Implement the data-driven visual architecture matching the reference website.
- **Deliverables:**
  - `ExperienceRenderer.jsx` state machine (`loading` → `hero` → `chapter` → `ending`) + CSS variable theme injection + keyboard/wheel/swipe navigation.
  - `LoadingCurtain.jsx` (obsidian backdrop, large display typography, preload progress, audio unlock CTA).
  - `PersistentNavbar.jsx` & `ChapterMenuOverlay.jsx` (dynamic `I`–`X` links, sound toggle, mobile/desktop chapter index).
  - `HeroAccordionBands.jsx` (dynamic `1–10` horizontal bands, GSAP hover accordion expansion, active display title reveal).
  - `ChapterStage.jsx`, `ChapterMediaLayer.jsx`, & `ChapterGalleryModal.jsx` (image Ken Burns, looping video, optional gallery drawer/lightbox, Roman numeral & editorial serif captions).
  - `EndCardStage.jsx` (left-side docked `1–10` thumbnail stack, right-side editorial headline/letter/CTAs, bottom quick-jump links, Replay button).
  - `AudioController.jsx` (fade-in/out background music synchronized with navbar mute toggle).
- **Acceptance Criteria:** Rendering a 5-chapter (or 1–10 chapter) JSON payload produces the complete interactive reference experience with zero hardcoded content.

### Task 05 — Signature GSAP Transitions, Petals & Spatial Callouts
- **Goal:** Implement the signature visual polish and choreography.
- **Deliverables:**
  - `TransitionDirector.jsx` implementing all 6 signature transitions + `crossfade`:
    1. `expanding-band` (Hero → Chapter)
    2. `bloom-dissolve` (warm white bloom dissolve)
    3. `smash-cut` (cinematic smash cut + display title impact)
    4. `eyelid-shutter` (top & bottom obsidian shutters)
    5. `slice-wipe` (alternating horizontal strip wipe)
    6. `band-docking` (final chapter → 5-band reassembly & left-side docking into End Card)
  - `PetalCanvas.jsx` (configurable floating petal styles, colors, density, `prefers-reduced-motion` support).
  - `SpatialCalloutLayer.jsx` (positioned editorial hairline pins and detail pills).
- **Acceptance Criteria:** Transitions run smoothly at 60fps with input locking, proper `gsap.context()` cleanup, and deterministic state recovery even on rapid chapter jumping.

### Task 06 — Creator Dashboard & OurStory Studio Editor
- **Goal:** Build the creator-facing studio interface with an obsidian editorial aesthetic.
- **Deliverables:**
  - `AuthPage.jsx` (Login / Register in obsidian editorial style).
  - `DashboardPage.jsx` (experience cards, status badges, Create / Duplicate / Preview / Publish / Delete / Copy Share URL).
  - `StudioPage.jsx` & modular panels:
    - `ChapterSidebar.jsx` (add/delete/duplicate/drag-reorder 1–10 chapters with live Roman numeral renumbering).
    - `ChapterEditor.jsx` (media mode selector, primary media + gallery uploader, caption/overlay text, transitionOut picker, `SpatialCalloutEditor.jsx`).
    - `BrandingThemePanel.jsx` (wordmark, loader/hero text, color pickers + curated presets, font selectors).
    - `AudioEffectsPanel.jsx` (music uploader/volume/loop, petal style/color/density, film grain toggle).
    - `EndingPanel.jsx` (headline, accent word, dedication letter, CTA configuration).
    - Split-pane or toggleable live preview powered by `ExperienceRenderer`.
- **Acceptance Criteria:** A creator can build an entire customized 1–10 chapter experience from scratch, reorder chapters, upload media, preview it live, save, and publish without touching code.

### Task 07 — Public Sharing, QA, Performance & Deployment
- **Goal:** Harden public playback, verify edge cases, and prepare production deployment.
- **Deliverables:**
  - `PublicExperiencePage.jsx` (`/s/:slug`), not-found / unpublished state, optional passcode unlock screen.
  - `PreviewExperiencePage.jsx` (`/preview/:id`) for authenticated draft testing.
  - Video preloading for adjacent chapters (`activeIndex + 1`) and mobile low-power video band optimization.
  - `client/vercel.json` SPA rewrites & Render backend `package.json` / `.env.example` documentation.
  - End-to-end verification across 1-chapter, 5-chapter (default), and 10-chapter experiences on desktop & mobile viewports.
- **Acceptance Criteria:** Deployed Vercel frontend communicates cleanly with Render backend, MongoDB Atlas, and Cloudinary; published `/s/:slug` links open cleanly in incognito browsers without authentication.

---

## External Service Setup Checklist (Required Before Task 02/03)
1. **MongoDB Atlas:** Cluster created, database user credentials & `MONGODB_URI` connection string ready.
2. **Cloudinary:** Account created (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
3. **JWT Secret:** Cryptographically random string for `JWT_SECRET`.
4. **Deployment Accounts (for Task 07):** Vercel project linked to `client/` and Render Web Service linked to `server/`.
