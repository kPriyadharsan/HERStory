# OurStory Studio — Technical Architecture (`ARCHITECTURE.md`)

**Version:** 1.0  
**Language Constraint:** Plain JavaScript only (ES Modules across frontend and backend; **no TypeScript**).

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    Creator["Creator Browser (Studio SPA)"] -->|"HTTPS / REST + JWT"| API["Render Backend (Node + Express)"]
    Recipient["Recipient Browser (Public Viewer)"] -->|"HTTPS / GET Public JSON"| API
    Creator -->|"Direct Signed Upload (Images, Video, Audio)"| Cloud["Cloudinary Media CDN"]
    Recipient -->|"Optimized Streaming Media (f_auto, q_auto)"| Cloud
    API -->|"Mongoose ODM"| DB["MongoDB Atlas"]
    API -->|"Generate Upload Signatures & Destroy Assets"| Cloud
    Vercel["Vercel Edge Hosting"] -->|"Serves React + Vite Bundle"| Creator
    Vercel -->|"Serves React + Vite Bundle"| Recipient
```

### Architectural Separation of Concerns
1. **Frontend (`client/` on Vercel):** Single-page React + Vite application containing two distinct route surfaces sharing a unified rendering engine:
   - **Creator Surface (`/login`, `/register`, `/dashboard`, `/studio/:id`, `/preview/:id`):** Editorial studio suite for building and previewing experiences.
   - **Recipient Surface (`/s/:slug`):** Distraction-free, unauthenticated full-screen cinematic experience renderer.
2. **Backend (`server/` on Render):** Stateless Express REST API handling JWT authentication, ownership authorization, experience schema validation, slug management, and Cloudinary signature generation/cleanup.
3. **Media Pipeline (Cloudinary):** Browsers upload heavy video/image/audio files **directly to Cloudinary** using short-lived backend-issued signatures, preventing Render memory spikes or request-timeout bottlenecks.
4. **Database (MongoDB Atlas):** Stores `User` and `Experience` documents (embedding ordered `chapters[]` for atomic reads and single-query public rendering).

---

## 2. Repository Structure

```text
E:\HERStory\
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── ARCHITECTURE.md
│   └── IMPLEMENTATION_PLAN.md
├── client/                          # React + Vite + Tailwind + GSAP (JavaScript)
│   ├── index.html                   # Google Fonts (Anton, Oswald, Cormorant Garamond, Inter)
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json                  # SPA rewrite rules
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles/
│       │   └── index.css            # Tailwind v4/v3 + CSS custom property tokens
│       ├── api/
│       │   ├── client.js            # Axios/fetch wrapper with JWT interceptor
│       │   ├── authApi.js
│       │   ├── experiencesApi.js
│       │   └── mediaApi.js
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── utils/
│       │   ├── romanNumerals.js     # 1..10 -> I..X
│       │   ├── cloudinaryUrl.js     # Poster/thumbnail/optimized URL derivation
│       │   ├── defaultTemplate.js   # Neutral 5-chapter starter generator
│       │   └── transitions.js       # Transition catalog & fallback selector
│       ├── experience/              # Shared Cinematic Renderer (Preview + Public)
│       │   ├── ExperienceRenderer.jsx
│       │   ├── LoadingCurtain.jsx
│       │   ├── PersistentNavbar.jsx
│       │   ├── ChapterMenuOverlay.jsx
│       │   ├── HeroAccordionBands.jsx
│       │   ├── ChapterStage.jsx
│       │   ├── ChapterMediaLayer.jsx
│       │   ├── SpatialCalloutLayer.jsx
│       │   ├── ChapterGalleryModal.jsx
│       │   ├── PetalCanvas.jsx
│       │   ├── TransitionDirector.jsx
│       │   ├── EndCardStage.jsx
│       │   └── AudioController.jsx
│       ├── studio/                  # Creator Dashboard & Studio UI
│       │   ├── DashboardPage.jsx
│       │   ├── StudioPage.jsx
│       │   ├── StudioTopBar.jsx
│       │   ├── ChapterSidebar.jsx
│       │   ├── ChapterEditor.jsx
│       │   ├── BrandingThemePanel.jsx
│       │   ├── AudioEffectsPanel.jsx
│       │   ├── EndingPanel.jsx
│       │   ├── MediaUploader.jsx
│       │   └── SpatialCalloutEditor.jsx
│       └── pages/
│           ├── AuthPage.jsx
│           ├── PublicExperiencePage.jsx
│           └── PreviewExperiencePage.jsx
└── server/                          # Node.js + Express.js + Mongoose (JavaScript)
    ├── package.json
    ├── .env.example
    └── src/
        ├── index.js                 # Server bootstrap & graceful shutdown
        ├── app.js                   # Express app, CORS, security middleware, routes
        ├── config/
        │   ├── env.js               # Validated environment variables
        │   ├── db.js                # MongoDB Atlas connection
        │   └── cloudinary.js        # Cloudinary SDK configuration
        ├── models/
        │   ├── User.js
        │   └── Experience.js
        ├── middleware/
        │   ├── authMiddleware.js    # JWT verification
        │   ├── errorHandler.js      # Centralized JSON error responses
        │   └── rateLimiter.js       # Auth & public endpoint protection
        ├── controllers/
        │   ├── authController.js
        │   ├── experienceController.js
        │   ├── mediaController.js
        │   └── publicController.js
        ├── routes/
        │   ├── authRoutes.js
        │   ├── experienceRoutes.js
        │   ├── mediaRoutes.js
        │   └── publicRoutes.js
        └── utils/
            ├── slugify.js
            └── defaultExperience.js
```

---

## 3. Data Model Design (MongoDB Atlas + Mongoose)

### 3.1 `User` Collection
| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | Auto | Primary key |
| `name` | String | Required, trim, max 80 | Creator display name |
| `email` | String | Required, unique, lowercase | Login identifier |
| `passwordHash` | String | Required, `select: false` | `bcrypt` hash (cost >= 10) |
| `createdAt` / `updatedAt` | Date | Auto timestamps | Mongoose `timestamps: true` |

### 3.2 `Experience` Collection
Embedding `chapters` inside `Experience` ensures **single-query reads** for the public viewer (`/s/:slug`), atomic reordering of 1–10 chapters, and clean duplication.

```javascript
// Conceptual Mongoose Structure (JavaScript)
Experience {
  _id: ObjectId,
  ownerId: ObjectId (ref: 'User', required, indexed),
  title: String (required, max 100),               // Internal dashboard title
  slug: String (required, unique, indexed),        // URL slug: /s/:slug
  status: 'draft' | 'published' (default: 'draft'),
  passcodeHash: String (default: null, select: false), // Optional recipient gate

  branding: {
    navWordmark: String (default: 'OUR STORY', max 20),
    loaderText: String (default: 'OUR STORY', max 24),
    heroTitle: String (default: 'STORY', max 16),
    metaDescription: String (max 160)
  },

  theme: {
    bgColor: String (default: '#080808'),
    surfaceColor: String (default: '#0D0D0F'),
    accentColor: String (default: '#F5E027'),
    textPrimary: String (default: '#F5F3EE'),
    textSecondary: String (default: '#8E8C88'),
    displayFont: 'Anton' | 'Oswald' (default: 'Anton'),
    serifFont: 'Cormorant Garamond' (default: 'Cormorant Garamond')
  },

  effects: {
    petalsEnabled: Boolean (default: true),
    petalStyle: 'rose' | 'jasmine' | 'blossom' | 'gold' (default: 'rose'),
    petalColor: String (default: '#E8A0A8'),
    petalDensity: 'low' | 'medium' | 'high' (default: 'medium'),
    filmGrain: Boolean (default: true)
  },

  audio: {
    enabled: Boolean (default: false),
    url: String (default: ''),
    publicId: String (default: ''),
    trackTitle: String (default: ''),
    volume: Number (min: 0, max: 1, default: 0.6),
    loop: Boolean (default: true)
  },

  chapters: [                                      // Validated: 1 <= length <= 10
    {
      _id: ObjectId,
      navLabel: String (required, max 24),         // e.g. "ORGANZA" -> "I · ORGANZA"
      caption: String (max 220),                   // Editorial italic serif caption
      showOverlayDisplayText: Boolean (default: false),
      overlayDisplayText: String (max 16),         // Optional oversized accent word
      mediaType: 'image' | 'video' | 'image_gallery' | 'video_gallery',
      primaryMedia: {
        url: String,
        publicId: String,
        resourceType: 'image' | 'video',
        posterUrl: String,                         // Derived or uploaded thumbnail
        width: Number,
        height: Number,
        duration: Number
      },
      gallery: [                                   // Max 12 items
        {
          url: String,
          publicId: String,
          resourceType: 'image' | 'video',
          caption: String
        }
      ],
      callouts: [                                  // Max 4 items
        {
          label: String (max 32),
          detail: String (max 120),
          xPercent: Number (min: 5, max: 95),
          yPercent: Number (min: 10, max: 90)
        }
      ],
      transitionOut: 'bloom-dissolve' | 'smash-cut' | 'eyelid-shutter' | 'slice-wipe' | 'crossfade'
    }
  ],

  ending: {
    headline: String (default: 'Five moments. One story.'),
    accentWord: String (default: 'One'),
    message: String (max 1000),
    primaryCtaText: String (default: 'WATCH AGAIN'),
    secondaryCtaText: String (default: 'EXPLORE CHAPTERS'),
    secondaryCtaMode: 'chapters' | 'external_link' (default: 'chapters'),
    secondaryCtaUrl: String (default: '')
  },

  viewsCount: Number (default: 0),
  publishedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 4. API Specification

### 4.1 Authentication (`/api/auth`)
- `POST /api/auth/register` — Creates user, hashes password with `bcrypt`, returns `{ user, token }`.
- `POST /api/auth/login` — Verifies credentials, returns `{ user, token }`.
- `GET /api/auth/me` — `[Auth]` Returns current creator profile.

### 4.2 Creator Experiences (`/api/experiences`) — All `[Auth]` + Owner Check
- `GET /api/experiences` — Lists creator's experiences (summary projection: `_id`, `title`, `slug`, `status`, `chaptersCount`, `thumbnailUrl`, `viewsCount`, `updatedAt`).
- `POST /api/experiences` — Creates a new experience seeded with the neutral 5-chapter default structure and a unique generated slug.
- `GET /api/experiences/:id` — Returns full experience document for Studio editing and `/preview/:id`.
- `PUT /api/experiences/:id` — Updates experience fields (branding, theme, effects, audio, chapters, ending, optional passcode). Enforces `1 <= chapters.length <= 10` and valid hex/enum constraints.
- `PATCH /api/experiences/:id/publish` — Sets `status` (`'draft' | 'published'`), validates slug availability and minimum chapter media readiness, sets `publishedAt`.
- `POST /api/experiences/:id/duplicate` — Clones experience as a new draft with `"-copy"` slug suffix.
- `DELETE /api/experiences/:id` — Deletes experience and triggers best-effort Cloudinary cleanup for assets no longer referenced by other experiences of that user.

### 4.3 Media Management (`/api/media`) — `[Auth]`
- `POST /api/media/signature` — Accepts `{ folderType: 'image' | 'video' | 'audio', experienceId }`, verifies ownership, returns Cloudinary `signature`, `timestamp`, `apiKey`, `cloudName`, `folder` (`ourstory/{userId}/{experienceId}`), and allowed resource type.
- `DELETE /api/media/asset` — Accepts `{ publicId, resourceType, experienceId }`, verifies ownership prefix `ourstory/{userId}/`, calls `cloudinary.uploader.destroy`.

### 4.4 Public Viewer (`/api/public`) — Unauthenticated
- `GET /api/public/experiences/:slug` —
  - Finds `{ slug, status: 'published' }`.
  - If `passcodeHash` is set and valid unlock header/token is absent, returns `{ requiresPasscode: true, branding, theme }` without leaking chapter media or personal messages.
  - Otherwise increments `viewsCount` asynchronously and returns sanitized public payload (omitting `ownerId`, `passcodeHash`).
- `POST /api/public/experiences/:slug/unlock` — Verifies recipient passcode via `bcrypt.compare` and returns a short-lived signed viewer token or unlocked payload.

---

## 5. Frontend Component Responsibilities & Data Flow

### 5.1 Dynamic Theme Injection
`ExperienceRenderer.jsx` reads `experience.theme` and binds CSS custom properties on its root container:
- `--exp-bg`, `--exp-surface`, `--exp-accent`, `--exp-text-primary`, `--exp-text-secondary`
- `--exp-font-display`, `--exp-font-serif`
This allows both the Public Viewer and the Studio Live Preview to render distinct color palettes and font pairings simultaneously without stylesheet collisions.

### 5.2 Cinematic Experience Engine (`src/experience/`)
| Component | Responsibility |
|---|---|
| `ExperienceRenderer` | Root orchestrator & state machine (`loading` \| `hero` \| `chapter` \| `ending`). Owns `activeStage`, `activeChapterIndex`, `isTransitioning` lock, keyboard/wheel/touch navigation listeners, and media preloader. |
| `LoadingCurtain` | Full-screen dark entrance showing `branding.loaderText` in display typography, preload progress bar, and `"Enter"` button (when audio is enabled, user click unlocks browser WebAudio/HTMLAudio autoplay cleanly). |
| `PersistentNavbar` | Fixed top navigation bar: left brand wordmark, center dynamic Roman numeral chapter links (`1..N`), right `SOUND` toggle + `MENU` drawer trigger. |
| `ChapterMenuOverlay` | Full-screen editorial chapter index (`I`–`X`) for jumping directly to Hero, any Chapter, or End Card on desktop and mobile. |
| `HeroAccordionBands` | Renders `N` (`1..10`, default 5) horizontal media bands. Uses GSAP for staggered entrance, hover/focus vertical accordion expansion, sibling compression, and oversized `branding.heroTitle` reveal. Clicking a band notifies `ExperienceRenderer` to run `expanding-band` into that chapter. |
| `ChapterStage` | Renders the active chapter full-screen (`100vw × 100vh`): Roman numeral badge, `navLabel`, editorial italic `caption`, optional `overlayDisplayText`, `Next`/`Prev` controls, and `"View Gallery (count)"` button when `gallery.length > 0`. |
| `ChapterMediaLayer` | Handles `image` (Ken Burns GSAP pan/zoom) vs `video` (auto-playing muted `<video playsInline loop>` with Cloudinary poster fallback and play/pause lifecycle synchronized with `activeChapterIndex`). |
| `SpatialCalloutLayer` | Renders interactive hairline pointer pins at `(xPercent, yPercent)` inside the chapter stage; reveals `detail` copy on hover/tap. |
| `ChapterGalleryModal` | Editorial dark lightbox/filmstrip drawer for `image_gallery` and `video_gallery` chapters, pausing background scroll navigation while open. |
| `PetalCanvas` | Lightweight `requestAnimationFrame` `<canvas>` particle engine rendering drifting petals (`rose`, `jasmine`, `blossom`, `gold`) scaled by density and disabled cleanly under `prefers-reduced-motion`. |
| `TransitionDirector` | GSAP choreography controller executing the signature visual transitions between outgoing and incoming scenes while locking user navigation until completion. |
| `EndCardStage` | Split-screen finale: left column docks `N` chapter thumbnails in a vertical stack; right column renders `ending.headline` (highlighting `accentWord`), personal `message`, Replay CTA, Secondary CTA, and bottom quick-jump strip. |
| `AudioController` | Manages `<audio>` element lifecycle, smooth GSAP volume fade-in/out, mute state persistence, and tab-visibility pause/resume. |

### 5.3 Transition Director Choreography (`TransitionDirector.jsx`)
To prevent choppy React re-mounts mid-animation, `ExperienceRenderer` keeps an **outgoing stage snapshot / layer** and **incoming stage layer** mounted inside a relative viewport container during the transition window (`isTransitioning = true`):
1. **`expanding-band` (Hero → Chapter):** Captures the clicked band's bounding rect, expands it smoothly via GSAP (`power3.inOut`) to `100vh`, while sibling bands slide/compress out of frame.
2. **`bloom-dissolve` (Default Ch I → II):** Overlays a luminous warm cream radial bloom (`#FFFDF7`) ramping opacity `0 → 1` (`0.45s`), swaps active chapter underneath, and dissolves `1 → 0` (`0.65s`).
3. **`smash-cut` (Default Ch II → III):** Instant zero-easing frame cut (`0ms` swap) paired with a crisp scale/typography punch (`scale: 1.04 → 1.0`) on the incoming frame and optional display word flash.
4. **`eyelid-shutter` (Default Ch III → IV):** Two full-width `#080808` shutter bars animate from top/bottom (`height: 0 → 50vh`), pause `60ms` to swap chapter, and retract (`50vh → 0`).
5. **`slice-wipe` (Default Ch IV → V):** Renders 5–6 horizontal DOM strip masks over the viewport; alternating odd/even strips wipe from `-100%` and `+100%` X-offsets (`stagger: 0.04s`) to reveal the incoming chapter.
6. **`band-docking` (Final Chapter → End Card):** Shrinks the active stage into 5 (or `N`) horizontal bands briefly, then animates the stacked thumbnails into the left-hand End Card column (`x`, `width`, `height` FLIP-style GSAP timeline) while the End Card typography fades in on the right.
7. **`crossfade` (Fallback / Optional):** Smooth `0.6s` opacity crossfade.

### 5.4 Studio Data Flow
1. `StudioPage` fetches `GET /api/experiences/:id` into local state (`draftExperience`) and tracks `isDirty` + `saveStatus` (`Saved` | `Saving...` | `Unsaved`).
2. Edits in `BrandingThemePanel`, `ChapterEditor`, `AudioEffectsPanel`, or `EndingPanel` update `draftExperience` immutably, immediately updating the embedded `ExperienceRenderer` preview if open.
3. Media uploads flow: `MediaUploader` → `POST /api/media/signature` → direct `POST https://api.cloudinary.com/v1_1/{cloud}/auto/upload` → updates `draftExperience.chapters[i].primaryMedia` (or `gallery`/`audio`) → auto-saves or prompts Save (`PUT /api/experiences/:id`).

---

## 6. Deployment & Infrastructure Architecture

- **Frontend (Vercel):**
  - Root directory: `client/`
  - Build command: `npm run build` (`vite build`)
  - Output: `dist/`
  - `vercel.json` rewrites all non-asset routes (`/(.*)`) to `/index.html` for React Router (`/s/:slug`, `/studio/:id`).
  - Env: `VITE_API_BASE_URL` pointing to Render backend URL.
- **Backend (Render Web Service):**
  - Root directory: `server/`
  - Start command: `npm start` (`node src/index.js`)
  - Env: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLIENT_ORIGIN` (Vercel origin for strict CORS).
- **Database (MongoDB Atlas):** M0/shared cluster initially, TLS enabled, compound/unique indexes on `User.email`, `Experience.slug`, and `Experience.ownerId`.
- **Media (Cloudinary):** Dedicated folder `ourstory/` with automatic format/quality optimization (`f_auto,q_auto`) and CORS configured for client playback/canvas safety.

---

## 7. Technical Risks, Mitigations & Dependencies

| Risk / Challenge | Impact | Mitigation Strategy |
|---|---|---|
| **Large Video Playback & Stuttering on Mobile/Slow Networks** | Hero 5-band simultaneous `<video>` playback can exhaust mobile decoders or bandwidth. | Use Cloudinary adaptive transformations (`q_auto,f_auto,w_1280` for chapters; `w_720,q_auto:eco` or animated poster previews on mobile hero bands) and pause off-screen `<video>` elements via `ExperienceRenderer`. On mobile touch devices, default inactive hero bands to crisp Cloudinary video-frame posters (`so_0,f_jpg`) and play video on the active/hovered band. |
| **Browser Audio Autoplay Blocking** | Modern browsers block unmuted `<audio>` without a user gesture. | Use the `LoadingCurtain` `"Enter Experience"` CTA as the explicit user gesture to start audio smoothly, and reflect true playback state in the navbar `SOUND [ON/OFF]` toggle. |
| **GSAP + React DOM Lifecycle Conflicts** | React unmounting DOM nodes mid-transition causes broken animations or memory leaks. | Wrap all GSAP animations in `gsap.context()` inside `useLayoutEffect` / `useEffect` with deterministic cleanup (`ctx.revert()`). Keep outgoing and incoming layers mounted via a controlled transition key inside `TransitionDirector`. |
| **Render Free-Tier Cold Starts** | First request to `/api/public/experiences/:slug` may take 20–40s after inactivity on Render free tier. | Show the signature dark `LoadingCurtain` immediately while fetching experience JSON; configure a lightweight `/api/health` endpoint and consider Render Starter tier for production sharing. |
| **Orphaned Cloudinary Media on Edit/Delete** | Deleted chapters or abandoned uploads accumulate storage costs. | Scope uploads to `ourstory/{userId}/{experienceId}/` and execute server-side Cloudinary deletion when an asset is explicitly removed or an experience is deleted (after checking no duplicated experience references the `publicId`). |
| **Slug Collisions & Reserved Routes** | Creator chooses `"login"`, `"studio"`, `"api"`, or an existing slug. | Maintain a server-side reserved-slug blocklist and validate uniqueness via live debounce check + MongoDB unique index (`11000` error mapped cleanly to HTTP `409`). |
| **CORS & Cloudinary Video Canvas/Headers** | Missing CORS headers break direct browser uploads or media loading. | Use Cloudinary's standard signed `POST /auto/upload` form-data endpoint (CORS-enabled by default) and strictly whitelist `CLIENT_ORIGIN` in Express `cors()`. |

### Key Package Dependencies (JavaScript Only)
- **Frontend (`client/`):** `react`, `react-dom`, `react-router-dom`, `gsap`, `tailwindcss`, `@dnd-kit/core` + `@dnd-kit/sortable` (or lightweight native/accessible drag-reorder for 1–10 chapters), `lucide-react` (minimal studio icons).
- **Backend (`server/`):** `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cloudinary`, `zod` (or `joi` / custom JS schema validators—plain JS compatible).
