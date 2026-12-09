# OurStory Studio — Product Specification (`PRODUCT_SPEC.md`)

**Version:** 1.0  
**Status:** Specification Phase (Task 00)  
**Working Name:** OurStory Studio  
**Target Stack:** React + Vite + Tailwind CSS + GSAP (JS only) | Node.js + Express.js (JS only) | MongoDB Atlas + Mongoose | Cloudinary | JWT + bcrypt

---

## 1. Repository Audit & Current State

### 1.1 Inspection Findings
- **Workspace Path:** `E:\HERStory`
- **Repository Status:** Empty greenfield directory. No `.git` repository, source files, package manifests, or configuration files exist yet.
- **Already Implemented:** None.
- **Needs to Be Created:**
  1. Monorepo folder structure (`/client`, `/server`, `/docs`) and Git initialization.
  2. Backend API server (`Express.js`), Mongoose data models (`User`, `Experience`, `MediaAsset`), JWT/bcrypt authentication middleware, Cloudinary signed-upload/asset-management integration, and public experience delivery endpoints.
  3. Frontend application (`React`, `Vite`, `Tailwind CSS`, `GSAP`, plain JavaScript — no TypeScript) encompassing:
     - **Public Cinematic Experience Engine** (data-driven renderer replicating the reference visual architecture).
     - **Creator Authentication & Multi-Experience Dashboard**.
     - **OurStory Studio Editor** (theme/typography/effects/music customizer, 1–10 chapter CRUD & drag-and-drop reordering, media & gallery uploader, spatial callout editor, transition selector, and live preview).
  4. Deployment configurations for **Vercel** (frontend) and **Render** (backend), plus environment templates and seed/starter templates.

---

## 2. Product Objective & Core Principles

### 2.1 Objective
**OurStory Studio** is a reusable, data-driven romantic experience creation platform enabling any developer or creator to craft, customize, preview, and publish a bespoke cinematic web story for their partner—without writing or modifying source code.

### 2.2 Core Product Principles
1. **Zero Hardcoded Content:** No fixed model, photos, videos, captions, music, brand name, or story text. Every visual and textual element is stored in MongoDB and rendered dynamically.
2. **Creator Ownership & Multi-Experience Support:** One authenticated creator account can manage multiple independent experiences (e.g., anniversary, birthday, proposal, travel memory), each with its own slug, theme, media, chapters, and publish state.
3. **Zero-Friction Recipient Playback:** Recipients open a unique shareable URL (e.g., `/s/:slug`) and immediately enter the full-screen cinematic experience with no login or account required.
4. **Editorial Film-Suite Aesthetic:** Both the public viewer and the creator studio embody an obsidian, high-contrast editorial look (`#080808`, `#0D0D0F`, `#F5E027`, `#F5F3EE`, `#8E8C88`) using `Anton`/`Oswald`, `Cormorant Garamond`, and `Inter`—explicitly avoiding generic SaaS or AI-generated dashboard styling.
5. **User-Uploaded AI & Personal Media:** Creators upload personal photos, videos, or externally generated media (such as Gemini-generated images and videos) directly through the Studio into Cloudinary. No Gemini API integration is required in v1.

---

## 3. User Personas & Core Journeys

### 3.1 Personas
- **Creator (Authenticated User):** Developer or partner crafting one or more romantic experiences. Uses desktop primarily for building/uploading, previews across desktop/mobile viewports, and shares the published link.
- **Recipient (Unauthenticated Viewer):** The partner receiving the URL. Views on desktop, tablet, or mobile in a distraction-free, full-screen cinematic playback flow.

### 3.2 Creator Journey
1. Sign up / log in with email & password.
2. View Dashboard listing all created experiences (Draft / Published status, chapter count, last updated, public URL copy button).
3. Click **New Experience** (starts with a clean, customizable 5-chapter default structure with placeholder prompts—not fixed personal content).
4. Configure **Experience Settings**:
   - Brand/hero wordmark (e.g., `"HER"`, `"US"`, partner's name/initials) & loading screen text.
   - Colors (obsidian/surface overrides, primary accent color defaulting to `#F5E027`, text colors).
   - Typography pairing (`Anton` vs `Oswald` display font, `Cormorant Garamond` serif, `Inter` UI).
   - Effects (floating petals toggle, petal style/color/density, ambient grain/vignette).
   - Background Music (upload MP3/AAC/WAV or select/paste audio URL, default volume, loop toggle).
   - Ending Screen (headline, accent word, dedication letter, primary & secondary CTA labels/links).
5. Manage **Story Chapters (1 to 10 chapters)**:
   - Add, delete, duplicate, and drag-and-drop reorder chapters.
   - Per chapter, choose media mode:
     - **Photograph** (single full-bleed photo with optional subtle Ken Burns motion).
     - **Looping Video** (full-bleed muted looping video + poster image).
     - **Photograph + Optional Gallery** (hero photo + interactive secondary photo/video gallery drawer/lightbox).
     - **Video + Optional Gallery** (hero video + interactive secondary photo/video gallery drawer/lightbox).
   - Edit chapter short label (for navbar/hero band), editorial italic caption, optional display overlay word, spatial callouts (label + x/y anchor position), and outgoing transition type.
6. **Preview** the full interactive experience inside the Studio or via a dedicated preview route (`/preview/:id`) before publishing.
7. **Publish** under a unique URL slug (`/s/:slug`), copy link, and share with the recipient.

### 3.3 Recipient Journey
1. Open `/s/:slug`.
2. Experience dark loading screen with large signature accent typography and subtle preload progress; if background music is enabled, offer an unobtrusive `"Enter Experience"` / `"Enter with Sound"` interaction (respecting browser autoplay policies) or auto-reveal with sound toggle in navbar.
3. Land on the **Hero Accordion Stage**: `N` horizontal cinematic bands (default 5) animate into view. Hovering/focusing any band smoothly expands it vertically while compressing siblings and revealing the massive display title.
4. Click any band (or `"Begin"` / scroll) to trigger the **Expanding Band Reveal** into Chapter I (or the chosen chapter).
5. Progress through Chapters `1..N` via scroll wheel, arrow keys, swipe gestures, on-screen `Next` trigger, or navbar chapter pills—experiencing the signature custom cinematic transitions between scenes.
6. Optionally open a chapter's **Gallery** (if configured) or inspect **Spatial Callouts**, toggle floating petals or audio in the navbar, and jump non-linearly via the top navigation bar or Menu drawer.
7. Transition from the final chapter via **Multi-Band Reassembly & Left-Side Docking** into the **End Card**, featuring docked chapter thumbnails, the creator's personal headline & letter, Replay button, and direct chapter links.

---

## 4. Reference Visual Architecture (Reverse-Engineered)

Every visual signature from the reference experience must be faithfully recreated as a **data-driven component system** that adapts cleanly from 1 to 10 chapters (with 5 chapters as the showcase default):

| # | Reference Feature | Visual & Behavioral Specification | Data-Driven Generalization |
|---|---|---|---|
| 1 | **Dark Loading Screen** | `#080808` full-screen canvas with oversized signature yellow (`#F5E027`) condensed uppercase typography, minimal progress line/counter, and smooth curtain/fade exit once critical hero assets are ready. | Driven by `experience.branding.loaderText`, `experience.theme.accentColor`, `experience.theme.bgColor`, and `experience.audio` autoplay prompt. |
| 2 | **Persistent Navigation Bar** | Fixed minimal top bar: Left = brand mark (`HER` style bold badge); Center = Roman numeral + short chapter title links (`I · LABEL`, `II · LABEL`, ...); Right = `SOUND` toggle pill + `MENU` button (opens full-screen editorial chapter index overlay on desktop/mobile). | Dynamically renders `1..N` chapters (`toRoman(index + 1)` + `chapter.navLabel`). Highlights active chapter; collapses center links into `MENU` drawer on narrow viewports. |
| 3 | **Horizontal Cinematic Bands (Hero)** | Full-viewport (`100vh` minus navbar clearance) stack of horizontal media strips separated by hairline `#080808` borders. Initial entrance animates bands sliding/revealing from black. | Renders `N` bands (`1–10`, default `5`). Each band displays the chapter's looping video or Ken-Burns image (`object-cover`). Default resting height = `100% / N`. |
| 4 | **Hover-Based Accordion Expansion** | Hovering (or keyboard-focusing / tapping on touch) a band expands its flex/height proportion smoothly (e.g., ~54%–60% for 5 bands) while sibling bands compress proportionally, revealing the oversized display typography (`experience.branding.heroTitle`) across the active frame and subtle chapter metadata. | Works dynamically for `1–10` bands via GSAP flex/height interpolation. Clicking a band launches directly into that chapter via the expanding-band transition. |
| 5 | **Full-Screen Visual Chapters** | Full-bleed `100vw × 100vh` visual stage with dark top/bottom legibility vignettes. Bottom-left: Roman numeral (`I`–`X`), chapter title, and subtle scene progress indicator. Bottom-center: editorial italic serif caption (`Cormorant Garamond`). Optional large yellow display typography overlay (as seen in Chapter III of reference). Optional Gallery button when chapter includes gallery items. | Supports 4 media modes: `image`, `video`, `image_gallery`, `video_gallery`. All text, media URLs, overlay typography toggle, and gallery arrays come from chapter documents. |
| 6 | **Floating Petals & Spatial Callouts** | **Petals:** Organic drifting petal particles floating across the viewport with 3D-like rotation, sway, and depth blur. **Spatial Callouts:** Minimal editorial hairline pointers + small pill badges anchored to coordinates (`x%`, `y%`) on the scene (e.g., fabric/detail notes or subtle interactive memory notes). | `experience.effects.petals` controls `enabled`, `preset` (`rose`, `jasmine`, `blossom`, `gold`, `none`), `color`, and `density`. Each chapter holds `callouts[]` with `{ text, detail, x, y, align }`. |
| 7 | **Custom Cinematic Transitions** | Signature transition choreography:<br>• **Hero → Ch I:** Expanding Band Reveal (`expanding-band`)<br>• **Ch I → II:** Warm White Bloom Dissolve (`bloom-dissolve`)<br>• **Ch II → III:** Cinematic Smash Cut (`smash-cut`)<br>• **Ch III → IV:** Top-and-Bottom Eyelid Shutter (`eyelid-shutter`)<br>• **Ch IV → V:** Alternating Horizontal Slice Wipe (`slice-wipe`)<br>• **Final Ch → End Card:** Multi-Band Reassembly & Left-Side Docking (`band-docking`) | Default 5-chapter template pre-assigns these exact signature transitions. Creators can customize `transitionOut` per chapter (supporting 1–10 chapters) and fall back to a deterministic signature cycle when adding new chapters. |
| 8 | **Multi-Thumbnail End-Card Layout** | Split-screen dark `#080808` editorial finale: Left column displays the `N` chapter thumbnails docked vertically in a crisp stacked strip; Right column features large editorial headline (with highlighted yellow/italic accent word), personal dedication copy, primary yellow pill CTA (`Replay`), secondary bordered CTA (`Chapters` / custom action), and bottom quick-jump chapter bar. | Dynamically stacks `1–10` chapter thumbnails on the left (using responsive grid/scroll strip if >6 chapters so layout stays balanced), and populates headline, body message, and CTA labels from `experience.ending`. |
| 9 | **Replay & Chapter Navigation** | Seamless non-linear jumping between Hero, any Chapter `1..N`, and End Card via navbar, Menu drawer, End Card thumbnails, keyboard (`ArrowUp/Down`, `ArrowLeft/Right`, `Space`, `1-9`), mouse wheel (debounced), and mobile vertical/horizontal swipe. Replay resets smoothly to Hero or Chapter I. | Single centralized `ExperienceStateMachine` coordinates active stage (`loading` \| `hero` \| `chapter` \| `ending`), transition locks, video playback synchronization, and audio continuity. |

---

## 5. Detailed Functional Requirements

### 5.1 Authentication & Security
- **FR-AUTH-01:** Creators register with `name`, `email`, and `password` (hashed via `bcrypt`, min cost 10).
- **FR-AUTH-02:** Creators log in and receive a signed JWT (`Authorization: Bearer <token>` or HttpOnly cookie / token header strategy—defined in `ARCHITECTURE.md`).
- **FR-AUTH-03:** All Studio & Experience mutation endpoints enforce authentication and strict ownership (`experience.ownerId === req.user.id`).
- **FR-AUTH-04:** Public viewer endpoints (`GET /api/public/experiences/:slug`) expose only published experiences (`status === 'published'`) and omit private creator metadata (email, internal user IDs).
- **FR-AUTH-05 (Optional Access Passcode):** Creators may optionally set a simple recipient passcode on a published experience if they want light privacy without requiring recipient accounts.

### 5.2 Experience Management (Dashboard)
- **FR-EXP-01:** List all experiences belonging to the logged-in creator with thumbnail, title, slug, status (`draft` / `published`), chapter count, view count (basic), and updated timestamp.
- **FR-EXP-02:** Create a new experience initialized with a clean, editable 5-chapter starter structure (no hardcoded personal story—uses neutral editorial prompts like `"Chapter I"`, `"Add your opening memory..."`).
- **FR-EXP-03:** Duplicate an existing experience (clones configuration and chapter references cleanly with a new unique slug).
- **FR-EXP-04:** Delete an experience (with confirmation; optionally cleans up orphaned Cloudinary assets owned exclusively by that experience).
- **FR-EXP-05:** Toggle publish status (`draft` ↔ `published`) and customize/validate unique URL slug (`/s/:slug`, lowercase alphanumeric + hyphens, reserved-word protection).

### 5.3 Studio Editor & Customization
- **FR-STU-01 (Branding & Copy):** Customize experience title, navbar wordmark, loader headline, hero oversized display word, and End Card (`headline`, `accentWord`, `message`, `primaryCtaText`, `secondaryCtaText`, `secondaryCtaUrl`).
- **FR-STU-02 (Theme & Typography):**
  - Color tokens with live presets + custom hex pickers: `bgColor` (default `#080808`), `surfaceColor` (default `#0D0D0F`), `accentColor` (default `#F5E027`), `textPrimary` (default `#F5F3EE`), `textSecondary` (default `#8E8C88`).
  - Display font selector (`Anton`, `Oswald`, `Bebas Neue` optional, defaulting to `Anton`), Editorial Serif (`Cormorant Garamond`, `Playfair Display` optional, defaulting to `Cormorant Garamond`), UI Font (`Inter`).
- **FR-STU-03 (Effects & Audio):**
  - Toggle floating petals (`enabled`, `style`, `color`, `density`: low/medium/high).
  - Toggle film grain/vignette overlay.
  - Upload or link background music track (`.mp3`, `.wav`, `.m4a`, `.ogg`), configure default volume (`0–100%`) and loop behavior.
- **FR-STU-04 (Chapter Management — 1 to 10 Chapters):**
  - Enforce `1 <= chapters.length <= 10`.
  - Add new chapter (up to 10), delete chapter (down to 1), and reorder chapters via drag-and-drop or up/down controls; Roman numerals (`I`–`X`) automatically recalculate based on order.
  - Per-chapter fields:
    - `navLabel` (short 1–3 word label for navbar/hero band).
    - `caption` (editorial italic subtitle).
    - `overlayDisplayText` (optional oversized accent word shown inside the chapter, e.g., reference Chapter III).
    - `showOverlayDisplayText` (boolean).
    - `mediaType`: `'image' | 'video' | 'image_gallery' | 'video_gallery'`.
    - `primaryMedia`: `{ url, publicId, resourceType, width, height, duration, posterUrl }`.
    - `gallery`: array of `{ url, publicId, resourceType, caption }` (max 12 items per chapter for performance).
    - `callouts`: array of spatial callouts `{ id, label, detail, xPercent, yPercent }` (max 4 per chapter).
    - `transitionOut`: `'bloom-dissolve' | 'smash-cut' | 'eyelid-shutter' | 'slice-wipe' | 'crossfade'`.
- **FR-STU-05 (Media Uploader):**
  - Direct upload from browser to Cloudinary via backend-signed upload signatures (avoids large video payloads bottlenecking the Render Express server).
  - Supports images (`jpg`, `png`, `webp`, `avif`), videos (`mp4`, `webm`, `mov` transformed/delivered as optimized `mp4`/`webm`), and audio (`mp3`, `m4a`, `wav`).
  - Progress bar, file-size/type validation, aspect-ratio preview, and asset deletion/replacement.
- **FR-STU-06 (Live Preview):**
  - Creators can preview an unpublished draft at `/preview/:experienceId` (authenticated) or inside an embedded preview viewport inside the Studio using the exact same `ExperienceRenderer` component as production.

---

## 6. Design System & Aesthetic Direction

### 6.1 Color Palette (Default "Obsidian & Gold" Preset)
| Token | Hex | Usage |
|---|---|---|
| `--color-bg-obsidian` | `#080808` | Primary canvas, loading screen, chapter letterbox/shutters, end card background |
| `--color-surface-dark` | `#0D0D0F` | Studio panels, cards, menu drawer, modals, subtle borders |
| `--color-accent-yellow` | `#F5E027` | Oversized display titles, primary CTAs, active indicators, key highlights |
| `--color-text-primary` | `#F5F3EE` | Primary headings, editorial captions, crisp body copy |
| `--color-text-secondary` | `#8E8C88` | Metadata, subtle instructions, inactive nav items, secondary descriptions |
| `--color-border-hairline` | `rgba(245, 243, 238, 0.12)` | Fine structural dividers, pill outlines, studio panel borders |

### 6.2 Typography
- **Display Font:** `Anton` (default) or `Oswald` — uppercase, tight tracking, bold editorial impact (`clamp(4rem, 16vw, 18rem)` for hero/loader overlays).
- **Editorial Serif:** `Cormorant Garamond` — regular & italic weights for romantic captions, chapter subtitles, and end-card headlines.
- **Interface Sans:** `Inter` — crisp tabular numerals, navbar labels, spatial callout tags, and Studio controls.

### 6.3 UI Craft Standards
- Studio interface must feel like an **independent cinema grading & storyboarding suite**: obsidian surfaces, `1px` hairline borders, monochrome controls with intentional `#F5E027` active states, high-whitespace editorial typography, and zero neon SaaS gradients or cluttered cards.
- Motion choreography must feel deliberate and weighted (custom cubic-bezier / GSAP `power3.inOut` / `expo.inOut` curves) and respect `prefers-reduced-motion`.

---

## 7. Scope & Non-Goals (Initial Release v1.0)

### 7.1 In Scope
- Multi-user creator accounts (JWT + bcrypt).
- Multi-experience dashboard & full Studio editor.
- 1–10 chapters per experience (5-chapter default starter structure).
- Image, looping video, and optional gallery per chapter.
- All 6 signature GSAP transitions + customizable transition assignment.
- Floating petals & spatial callouts.
- Background music upload & persistent playback controls.
- Unique public URL (`/s/:slug`) with unauthenticated recipient viewing.
- Responsive design (Desktop ultrawide/16:9, Laptop, Tablet, Mobile portrait).

### 7.2 Out of Scope (v1.0)
- Built-in Gemini API / AI image/video generation inside the app (users upload their own Gemini-generated or personal assets).
- Real-time collaborative multi-editor editing.
- Custom top-level domain mapping per experience (uses path slugs `/s/:slug` on deployed frontend).
- E-commerce / billing / subscription paywalls.
- Server-side video transcoding workers (handled natively by Cloudinary upload/delivery transformations).
