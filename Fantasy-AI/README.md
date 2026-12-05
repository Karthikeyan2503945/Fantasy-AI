# Fantasy AI — Creative AI SaaS Workspace

> **Think Once. Create Everything.**  
> A cosmic, glassmorphic AI content-creation SaaS web application built with **React 18**, **Vite 6**, **Tailwind CSS v4**, and **Framer Motion**.

This document is a top-to-bottom breakdown of everything completed in **Fantasy AI** (`fantasy-ai` v`0.1.0`) so far — covering architecture, routing, pages, components, visual effects, styling system, assets, and what is currently live UI/simulated state versus awaiting backend integration.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [Project Structure](#3-project-structure)
4. [Application Flow & Routing](#4-application-flow--routing)
5. [Pages Completed (Top to Bottom)](#5-pages-completed-top-to-bottom)
   - [Landing Page (`/`)](#51-landing-page-)
   - [Login Gate (`/login`)](#52-login-gate-login)
   - [Dashboard Workspace (`/app`)](#53-dashboard-workspace-app)
6. [Component Architecture Breakdown](#6-component-architecture-breakdown)
   - [Layout, Navigation & Modals](#61-layout-navigation--modals)
   - [AI Generation & Pipeline Components](#62-ai-generation--pipeline-components)
   - [Workspace Telemetry & History Cards](#63-workspace-telemetry--history-cards)
   - [Backgrounds, Shaders & Experimental Visual Components](#64-backgrounds-shaders--experimental-visual-components)
7. [Design System & Styling (`src/style.css`)](#7-design-system--styling-srcstylecss)
8. [Assets & Template History](#8-assets--template-history)
9. [Current Implementation Status (Completed vs. Pending)](#9-current-implementation-status-completed-vs-pending)
10. [Getting Started & Scripts](#10-getting-started--scripts)

---

## 1. Project Overview

**Fantasy AI** is a dark-themed AI creative studio designed to let creators, marketers, and businesses convert a single seed idea into multiple content deliverables from one workspace:

- **Full Campaign Generation**: Blog draft, social media posts, and an AI image prompt from a single prompt.
- **Modular Quick-Action Pipelines**:
  - `Idea → Blog` (`5 credits`)
  - `Blog → Social Pack` (`3 credits`)
  - `Text → Image` (`20 credits`)
  - `Text → Video Script` (`10 credits`)
  - `SEO Audit Optimizer` (`2 credits`)

Visually, the application blends two custom dark cosmic themes:
- **FlowSync Theme** on the landing page (deep space backdrop, magenta `#d946ef` / violet `#a855f7` accents, orbital feature ring, and sparkle particles).
- **Zyricon Theme** on the dashboard (translucent `#0a061a` / `#0e0922` glassmorphic cards, subtle purple borders, and animated radial auras).

---

## 2. Tech Stack & Dependencies

Defined in [`package.json`](./package.json), [`vite.config.js`](./vite.config.js), and [`index.html`](./index.html):

| Category | Technology / Package | Version | Purpose in Project |
| :--- | :--- | :--- | :--- |
| **UI Library** | `react`, `react-dom` | `^18.3.1` | Core component rendering (`React.StrictMode`) |
| **Build Tool** | `vite`, `@vitejs/plugin-react` | `^6.0.0`, `^4.3.4` | Fast dev server & production bundling |
| **Routing** | `react-router-dom` | `^7.18.2` | Client-side routing (`/`, `/login`, `/app`) |
| **Animation** | `framer-motion` | `^11.18.0` | Route transitions, modals, staggered hero entrance, hover/orb motion |
| **Styling** | `tailwindcss`, `@tailwindcss/vite` | `^4.0.0` | Tailwind CSS v4 with `@theme` design tokens & custom CSS utilities |
| **Icons** | `lucide-react` | `^0.474.0` | UI, navigation, pipeline, and action icons |
| **Fonts** | Google Fonts (`Inter`, `Dancing Script`) | — | Loaded in `index.html` for UI typography and orbital cursive copy |
| **Installed (Unwired)** | `@supabase/supabase-js` | `^2.45.1` | Installed for future authentication & persistence (not yet imported in `src/`) |
| **Installed (Unwired)** | `jimp` | `^0.22.12` | Installed image-processing dependency (not yet imported in `src/`) |
| **Type Defs** | `@types/react`, `@types/react-dom` | `^18.3.1` | Editor/TypeScript typing support |

---

## 3. Project Structure

```text
Fantasy-AI/
├── .vscode/
│   └── extensions.json           # Legacy template recommendation (Vue.volar)
├── dist/                         # Pre-built Vite production output
├── public/
│   ├── favicon.svg               # Legacy SVG icon
│   ├── icons.svg                 # Legacy SVG sprite
│   └── vortex-bg.jpg             # Blurred vortex backdrop used by ThemedBackground
├── src/
│   ├── assets/
│   │   ├── Favicon.png           # Active app favicon (linked in index.html)
│   │   ├── Landing-page.png      # Active cosmic planet wallpaper (FantasyHero & AuraBackground)
│   │   ├── img-1.jpg ... img-9.jpg # 9 local lifestyle/social images (DiagonalImageSlider)
│   │   ├── landing_background_16k.jpg
│   │   ├── original_planet.jpg
│   │   ├── Web wallpaper.jpeg
│   │   └── vue.svg               # Legacy Vite template asset
│   ├── components/
│   │   ├── AuraBackground.jsx    # Fixed space wallpaper + animated radial glows (Dashboard)
│   │   ├── AuroraCanvas.jsx      # Standalone WebGL GLSL FBM aurora shader background
│   │   ├── AvatarDropdown.jsx    # Top-right user avatar & account dropdown menu
│   │   ├── BlackHoleVortex.jsx   # Standalone HTML5 Canvas 2D gravitational lensing simulation
│   │   ├── CTAButton.jsx         # Reusable primary glow / outline / fallback motion button
│   │   ├── CreditsCard.jsx       # AI credits usage meter, progress bar, and renewal date
│   │   ├── DiagonalImageSlider.jsx # Standalone -22deg multi-column infinite image marquee
│   │   ├── FantasyHero.jsx       # Landing page hero, navbar, orbital ring, stats & social proof
│   │   ├── FantasyLogo.jsx       # Gradient "F" badge + "Fantasy AI" wordmark (sm / lg)
│   │   ├── FeatureCard.jsx       # Individual quick-action pipeline node card
│   │   ├── FeatureGrid.jsx       # Responsive carousel (mobile) / 5-col grid (desktop)
│   │   ├── Footer.jsx            # Copyright footer with "default" and "landing" variants
│   │   ├── GeneratorForm.jsx     # Auto-resizing prompt input + typewriter placeholder cycle
│   │   ├── HeroSandbox.jsx       # Dashboard prompt hero with 3D-styled orb & action chips
│   │   ├── LogoutModal.jsx       # Blurred backdrop confirmation modal on logout
│   │   ├── MoonEclipse.jsx       # Standalone GPU-composited eclipse crescent glow component
│   │   ├── NavBar.jsx            # Sticky dashboard top bar (links, model pill, actions, avatar)
│   │   ├── ProjectHistory.jsx    # Interactive recent projects list with per-item context menu
│   │   ├── RecentActivity.jsx    # Activity feed with categorized icons and timestamps
│   │   ├── ResultsPanel.jsx      # Renders generated blog draft, social posts & image prompt
│   │   ├── Sidebar.jsx           # Collapsible desktop sidebar + mobile drawer + upgrade card
│   │   └── ThemedBackground.jsx  # Blurred vortex image + dark radial vignette (LoginPage)
│   ├── pages/
│   │   ├── DashboardPage.jsx     # Main SaaS workspace (/app)
│   │   ├── LandingPage.jsx       # Marketing entry page (/)
│   │   └── LoginPage.jsx         # Authentication gate (/login)
│   ├── App.jsx                   # BrowserRouter + AnimatePresence route transitions
│   ├── main.jsx                  # React root mount
│   └── style.css                 # Tailwind v4 theme tokens, keyframes, and custom UI classes
├── index.html                    # HTML shell, Google Fonts, title & favicon
├── package.json                  # Project manifest & scripts
├── vite.config.js                # Vite + React + Tailwind v4 plugin config
└── README.md                     # Project documentation
```

---

## 4. Application Flow & Routing

Configured in [`src/App.jsx`](./src/App.jsx):

- Uses `BrowserRouter` with `AnimatedRoutes` wrapping `<Routes>` inside `<AnimatePresence mode="wait">` keyed by `location.pathname`.
- **Route Map**:
  1. **`/` → `LandingPage`** (`src/pages/LandingPage.jsx`) — Entry marketing experience; all primary login/signup/CTA buttons trigger navigation to `/login`.
  2. **`/login` → `LoginPage`** (`src/pages/LoginPage.jsx`) — Sign-in form; submitting valid non-empty credentials triggers a simulated `1500ms` verification state and navigates to `/app`. Clicking **Back** returns to `/`.
  3. **`/app` → `DashboardPage`** (`src/pages/DashboardPage.jsx`) — Full workspace dashboard; confirming logout in `LogoutModal` navigates back to `/`.

---

## 5. Pages Completed (Top to Bottom)

### 5.1 Landing Page (`/`)
**Files:** [`src/pages/LandingPage.jsx`](./src/pages/LandingPage.jsx), [`src/components/FantasyHero.jsx`](./src/components/FantasyHero.jsx)

- **Page Transition**: Wrapped in `motion.div` (`opacity: 0 → 1`, exit `scale: 0.98`, `0.5s`).
- **Backdrop & Atmosphere**:
  - Full-viewport cosmic planet artwork (`src/assets/Landing-page.png`) framed at `objectPosition: '65% center'` with dual dark readability gradients.
  - 10 CSS-animated `.sparkle-particle` dots (`SPARKLES_DATA`) distributed across the viewport.
- **Top Navigation Bar**:
  - Left: `<FantasyLogo size="sm" />`.
  - Center (`md:flex`): `Home` (active magenta underline `#d946ef`), `Features`, `How it Works`, `Pricing`, `About`.
  - Right: `Log in` and rounded `Sign up` buttons (both navigate to `/login`).
- **Two-Column Hero**:
  - **Left Column** (staggered Framer Motion `staggerContainer` + `fadeUp` animation):
    - `.badge-pill` with `Sparkles` icon: *"Your AI Creative Workspace"*.
    - Headline: **"Think Once."** / **"Create Everything."** with subtle purple-to-fuchsia pill highlights and `#d946ef` periods.
    - Subtitle explaining single-idea-to-multi-format creation.
    - Dual CTAs: **Get Started** (`.btn-premium-start`) and **Watch a demo** (`.btn-outline-cta`).
    - **Stats Row**: `10K+ Creators` | `50K+ Content Generated` | `4.9/5 ★★★★★ User Rating`.
    - **Social Proof**: Overlapping 4-avatar gradient stack (`A`, `M`, `S`, `R`) + creator trust text.
  - **Right Column (`lg:flex`) — Orbital Feature Ring**:
    - `.orbital-container` (`520px` desktop, responsive `480px`/`400px` breakpoints) with pulsing `.orbital-ring`.
    - Centered `Dancing Script` tagline: *"One Idea / Infinite Creations"*.
    - 6 glassmorphic `.orbital-icon-card` nodes positioned mathematically (`cos` / `sin` at `240px` radius) with continuous floating bob animations:
      - `Blog` (`-75°`), `Social` (`-25°`), `Video` (`25°`), `AI Chat` (`70°`), `SEO` (`135°`), `Image` (`200°`).
- **Footer**: `<Footer variant="landing" />` showing current year copyright (`Fantasy AI Inc.`).

---

### 5.2 Login Gate (`/login`)
**Files:** [`src/pages/LoginPage.jsx`](./src/pages/LoginPage.jsx), [`src/components/ThemedBackground.jsx`](./src/components/ThemedBackground.jsx)

- **Background (`ThemedBackground`)**: Full-screen `public/vortex-bg.jpg` with `blur(20px) brightness(0.90)` and `scale-110` layered under a radial vignette gradient (`rgba(2, 6, 23, 0.36)` center → `0.76` edges) to preserve a clean dark central focus zone.
- **Top Header**: `<FantasyLogo size="lg" />` and a `Back` button returning to `/`.
- **Glassmorphic Card (`max-w-lg`)**:
  - `bg-slate-950/40 backdrop-blur-md shadow-2xl` with Framer Motion slide-up entrance.
  - **Header**: `"Welcome Back"` / `"Sign in to your Fantasy AI"`.
  - **Form Fields**:
    - **Email Address** (`Mail` icon, required email input, blue focus ring).
    - **Password** (`Lock` icon, required password input, `Forgot?` link).
  - **Trust & Session Row**: `"Keep me signed in"` checkbox + emerald `SECURED` indicator (`ShieldCheck` icon).
  - **Submit Button**: Uses `<CTAButton variant="primary">`, disables when fields are empty or submitting, displays a spinner + `"Verifying user..."` during the `1500ms` simulated authentication timeout, then routes to `/app`.
  - **Account Footer**: *"Don't have an Account? Create Account"* link + `<Footer />`.

---

### 5.3 Dashboard Workspace (`/app`)
**File:** [`src/pages/DashboardPage.jsx`](./src/pages/DashboardPage.jsx)

The main workspace manages state for `isGenerating`, `generatedPack`, `isSidebarCollapsed`, `isMobileSidebarOpen`, `isLogoutModalOpen`, `seedIdea`, `credits` (initial `874`), and `projects` (seeded with 3 `INITIAL_PROJECTS`).

From top to bottom and left to right:
1. **Fixed Cosmic Backdrop (`AuraBackground`)** behind the entire dashboard.
2. **Left Navigation Rail (`Sidebar`)** — fixed desktop (`260px` expanded / `72px` collapsed) and slide-over mobile drawer. Main content offsets dynamically via `--sidebar-w`.
3. **Sticky Top Bar (`NavBar`)** — mobile drawer trigger, nav links, `"Fantasy AI v2.0"` model pill, `"Configuration"` & `"Export"` pills, and `<AvatarDropdown />`.
4. **Main Glassmorphic Scroll Container (`.glass-card`, max-width `1400px`)**:
   - **Hero AI Prompt Sandbox (`HeroSandbox` + `GeneratorForm`)**: Animated floating sphere (`AnimatedOrb`), quick-select action chips, typewriter prompt box, and shortcut strip.
   - **Quick Actions (`FeatureGrid` + `FeatureCard`)**: 5 interactive pipeline nodes that generate targeted content for the current `seedIdea` (or fallback `'My Test Campaign Idea'`) after a `1500ms` simulated run, deduct the node's credit cost, update `ResultsPanel`, and prepend to `projects`.
   - **Two-Column Content & Telemetry Grid (`lg:grid-cols-3`)**:
     - **Left (`lg:col-span-2`)**: `<ResultsPanel data={generatedPack} />` displaying the latest generated or selected project's blog draft, social posts, and image prompt.
     - **Right (`1` col)**: `<CreditsCard />`, `<ProjectHistory />`, and `<RecentActivity />`.
5. **Logout Confirmation (`LogoutModal`)**: Triggered from both `Sidebar` and `AvatarDropdown`; confirming resets back to `/`.

---

## 6. Component Architecture Breakdown

### 6.1 Layout, Navigation & Modals

- **[`FantasyLogo.jsx`](./src/components/FantasyLogo.jsx)**: Renders the gradient `"F"` square badge (`#8b5cf6 → #d946ef`) and `"Fantasy AI"` gradient wordmark in `sm` and `lg` sizes.
- **[`CTAButton.jsx`](./src/components/CTAButton.jsx)**: Supports `primary` (`.btn-premium-start`), `outline` (`.btn-outline-cta`), and `secondary`/disabled fallback styles with Framer Motion hover/tap spring scaling.
- **[`Sidebar.jsx`](./src/components/Sidebar.jsx)**:
  - Collapsible desktop sidebar (`72px` vs `260px`) + responsive mobile drawer with blurred backdrop (`AnimatePresence`).
  - 3 grouped navigation sections:
    - **CREATE**: `Home`, `AI Chat`, `Blog Generator`, `Image Generator`, `Video Generator`, `SEO Optimizer`
    - **WORKSPACE**: `Workspace`, `Projects`, `History`
    - **SYSTEM**: `Settings`, `Subscription`, `Help`
  - Hover tooltips in collapsed mode, active left purple indicator bar, `"Upgrade to premium"` card (`Crown` icon), and bottom `"Log Out"` button.
- **[`NavBar.jsx`](./src/components/NavBar.jsx)**:
  - Sticky frosted header (`backdropFilter: blur(24px)`).
  - Desktop nav tabs (`Home`, `Features`, `Plans`, `About`) with gradient active underline + scrollable mobile pill strip.
  - Center `"Fantasy AI v2.0"` selector pill, `"Configuration"` and `"Export"` action buttons, and `AvatarDropdown`.
- **[`AvatarDropdown.jsx`](./src/components/AvatarDropdown.jsx)**:
  - Displays user initials (`JD` / `Jane Doe` / `jane.doe@example.com` passed from `DashboardPage`), animated dropdown with outside-click dismissal, menu items (`Profile`, `Create Avatar`, `Change Avatar`, `Settings`), and `Log Out`.
- **[`LogoutModal.jsx`](./src/components/LogoutModal.jsx)**:
  - Accessible modal (`role="dialog"`, `aria-modal="true"`) with blurred backdrop, spring animation, close (`X`) button, `Cancel`, and `Log out` confirmation.
- **[`Footer.jsx`](./src/components/Footer.jsx)**:
  - Minimal copyright bar supporting `"default"` and `"landing"` contrast styles.

---

### 6.2 AI Generation & Pipeline Components

- **[`HeroSandbox.jsx`](./src/components/HeroSandbox.jsx)**:
  - Renders `AnimatedOrb` (floating 3D radial-gradient sphere with specular highlight), headline *"Ready to Create Something New?"*, and 3 quick-select action chips (`Create Image`, `Brainstorm`, `Make a plan`).
  - Hosts `GeneratorForm` inside a focus-glow wrapper and displays a bottom shortcut strip (`Blog`, `Image`, `Video`, `SEO` + `⏎ Send` / `⇧⏎ Line` keyboard hints).
- **[`GeneratorForm.jsx`](./src/components/GeneratorForm.jsx)**:
  - Auto-resizing `<textarea>` (up to `120px`) with a `useEffect` typewriter/backspace placeholder loop cycling through 6 creative prompts (`PROMPTS`) whenever unfocused and empty.
  - Submits on `Enter` (allows newlines with `Shift+Enter`).
  - Includes `Attach`, `Settings`, `Options`, `Mic`, and gradient submit button with loading spinner (`isGenerating`).
- **[`FeatureGrid.jsx`](./src/components/FeatureGrid.jsx) & [`FeatureCard.jsx`](./src/components/FeatureCard.jsx)**:
  - Mobile horizontal scroll-snap carousel (`snap-x snap-mandatory`) scaling up to a 5-column desktop grid (`lg:grid-cols-5`).
  - Each `FeatureCard` maps a color gradient token to themed icon/badge hues, displays title, 2-line clamped description, credit cost pill, and hover glow.
- **[`ResultsPanel.jsx`](./src/components/ResultsPanel.jsx)**:
  - Animated output viewer displaying project title, `"{creditsSpent} credits used"` badge, and conditional sections for **Blog Draft** (monospace), **Social Posts** (card list), and **Image Prompt** (italicized prompt card).

---

### 6.3 Workspace Telemetry & History Cards

- **[`CreditsCard.jsx`](./src/components/CreditsCard.jsx)**:
  - Displays credit counter (`874 / 1,000` initially), remaining count, purple-to-magenta gradient progress bar, renewal date (`September 1, 2026`), and `"Upgrade Plan"` button.
  - *Implementation note*: `DashboardPage` passes `used={credits}` (initialized at `874`) and decrements `credits` as tasks run, while `CreditsCard` displays `used / total` and `total - used remaining`.
- **[`ProjectHistory.jsx`](./src/components/ProjectHistory.jsx)**:
  - Lists saved/generated projects (pre-seeded with 3 mock projects: *"Sustainable smart home energy devices"*, *"Top 5 habits of hyper-productive developers"*, *"Decentralized social media platform startup"*).
  - Clicking a project loads its `data` into `ResultsPanel` and populates `seedIdea`.
  - Hovering reveals a `MoreHorizontal` menu (`View`, `Rename`, `Duplicate`, `Delete`) with click-outside dismissal.
- **[`RecentActivity.jsx`](./src/components/RecentActivity.jsx)**:
  - Displays 5 pre-populated activity rows (`blog`, `social`, `image`, `seo`, `chat`) with color-coded icons and relative timestamps.

---

### 6.4 Backgrounds, Shaders & Experimental Visual Components

In addition to the active backgrounds (**`AuraBackground.jsx`** on `/app` and **`ThemedBackground.jsx`** on `/login`), the `src/components/` directory includes 4 self-contained visual components built during exploration and UI prototyping (currently standalone / not mounted in the 3 active pages):

- **[`AuroraCanvas.jsx`](./src/components/AuroraCanvas.jsx)**:
  - Full-screen **WebGL 1 GLSL** fragment shader rendering smooth animated aurora bands via 5-octave Fractal Brownian Motion (`fbm`) simplex-style noise.
  - Accepts `speed`, `intensity`, and `interactive` props; reacts to mouse coordinates (`u_mouse`), caps device pixel ratio (`<= 2`), and releases GPU resources (`WEBGL_lose_context`) on unmount.
- **[`BlackHoleVortex.jsx`](./src/components/BlackHoleVortex.jsx)**:
  - **HTML5 Canvas 2D** physics-inspired gravitational lensing simulation tracing 350 orbital and edge-launched light paths deflected around a central event horizon (`horizonRadius = min(width, height) * 0.2`).
  - Colors streams radially (blue/purple on the left, red/purple on the right), applies sinusoidal tangent wave motion at `requestAnimationFrame`, adapts via `ResizeObserver`, and draws background stars plus a 4-pointed star flare.
- **[`MoonEclipse.jsx`](./src/components/MoonEclipse.jsx)**:
  - Eclipsed crescent light-source graphic with an off-center Earth shadow circle, static violet/fuchsia glow shadows, opacity-only Framer Motion pulse (for GPU compositing), and an orbiting dashed space-dust ring (`animate-orbit`).
- **[`DiagonalImageSlider.jsx`](./src/components/DiagonalImageSlider.jsx)**:
  - High-performance pure-CSS diagonal image marquee rotated at `-22deg` (`tiltAngle`) across 4 staggered-speed columns using local assets `src/assets/img-1.jpg` through `img-9.jpg`.
  - Includes category pill badges (`Food & Culinary`, `Architecture`, `Automotive`, `Fashion & Style`, `Social Media`, etc.), vignette/edge-fade overlays, and `prefers-reduced-motion` fallback.

---

## 7. Design System & Styling (`src/style.css`)

- **Tailwind CSS v4 (`@import "tailwindcss";`)** with custom `@theme` tokens:
  - **FlowSync Brand Palette**: `--color-fantasy-violet`, `--color-fantasy-fuchsia`, `--color-fantasy-pink`, `--color-fantasy-magenta` (`#d946ef`).
  - **Zyricon Dashboard Palette**: `--color-zyricon-bg` (`#0d0a1a`), `--color-zyricon-surface`, `--color-zyricon-card`, `--color-zyricon-border`, `--color-zyricon-accent` (`#a855f7`).
  - **Surface Colors**: `--color-surface-primary` (`#020617`), `--color-surface-card`, `--color-surface-elevated`.
- **Custom Keyframes**: `float`, `glow-pulse`, `orbit`, `crescent-pulse`, `float-icon`, `shimmer`, `gradient-rotate`, `subtle-drift`, `sparkle-float`, `ring-pulse`.
- **Custom Component Classes**:
  - Landing: `.btn-premium-start`, `.btn-outline-cta`, `.badge-pill`, `.orbital-container`, `.orbital-ring`, `.orbital-icon-card`, `.orbital-cursive-text`, `.sparkle-particle`, `.stats-row`, `.social-proof`, `.floating-icon-tile`.
  - Dashboard Glassmorphism: `.glass-card`, `.glass-card-inner`, `.glass-panel`.
  - Utilities & Accessibility: custom thin purple scrollbar, `.scrollbar-hide`, smooth scrolling, and `@media (prefers-reduced-motion: reduce)` reset.

---

## 8. Assets & Template History

- **Active Assets**:
  - `src/assets/Favicon.png` — Page icon configured in `index.html`.
  - `src/assets/Landing-page.png` — Hero and dashboard space planet background.
  - `public/vortex-bg.jpg` — Blurred vortex wallpaper used in `ThemedBackground.jsx` (`/login`).
- **Component-Specific / Alternate Assets**:
  - `src/assets/img-1.jpg` – `src/assets/img-9.jpg` — Imported by `DiagonalImageSlider.jsx`.
  - `src/assets/landing_background_16k.jpg`, `src/assets/original_planet.jpg`, `src/assets/Web wallpaper.jpeg` — Alternate background wallpapers stored in assets.
- **Template Remnants**:
  - `src/assets/vue.svg`, `public/favicon.svg`, `public/icons.svg`, and `.vscode/extensions.json` (`Vue.volar`) remain from the initial Vite starter template prior to building the React app.

---

## 9. Current Implementation Status

### Completed & Production Hardened
- React 18 + Vite 6 + Tailwind CSS v4 frontend with ESLint (`npm run lint`) and Vitest + React Testing Library (`npm test`).
- Multi-route navigation (`/`, `/login`, `/reset-password`, `/app`, `/app/:tab`) backed by hardened auth (`AuthContext`, short-lived JWT + rotating refresh tokens, Google OAuth when `VITE_GOOGLE_CLIENT_ID` is set, real password reset, profile & password management).
- **BYOK User API Key Connections & Dynamic Model Discovery** exclusively supporting **OpenAI**, **Anthropic Claude**, **Google Gemini**, and **DeepSeek** encrypted via AES-256-GCM envelope encryption on the backend.
- **Persistent Workspaces**: PostgreSQL-backed `ChatView` threads with SSE streaming & auto-titling, `ProjectsView` CRUD/duplication, `HistoryView` & `LibraryView` backed by `generations`, `SettingsView` (`preferences` JSONB), and `AnalyticsView` (`GET /api/analytics/summary`).
- **Real File Uploads & Multimodal Context**: `PromptComposer` uploads `.txt`, `.md`, `.csv`, `.json`, `.pdf`, `.docx`, and vision images (`.png`, `.jpg`, `.webp`) via `POST /api/uploads`.
- **Honest Media Studios & Billing**: `ImagesView` (OpenAI DALL-E 3 / Gemini Imagen 3), `AudioView` (OpenAI TTS + MP3 playback/download), `VideoView` (**AI Storyboard & Motion Script**), and PostgreSQL-persisted Pro Waitlist (`POST /api/billing/waitlist`).

---

## 10. Getting Started & Scripts

Run commands from inside the `Fantasy-AI/` directory:

```bash
# 1. Install dependencies & configure Fantasy-AI/.env (from .env.example)
npm install

# 2. Lint source files
npm run lint

# 3. Run Vitest + React Testing Library tests
npm test

# 4. Build for production (outputs to dist/)
npm run build

# 5. Start the Vite development server
npm run dev
```
