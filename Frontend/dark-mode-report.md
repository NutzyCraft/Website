# Dark Mode Report (`Frontend/`)

## 1. Summary
- **Scope:** `Frontend/` only (`backend/` untouched).
- **Styling stack:** Tailwind CSS v4 (`@tailwindcss/vite`) with semantic tokens defined in `@theme` inside [src/index.css](src/index.css) and overridden in `:root[data-theme="dark"]` inside `@layer base`.
- **Theme mechanism:**
  - No-flash boot script in [index.html](index.html) (`<head>`) reads `localStorage['nc-theme']` or falls back to `prefers-color-scheme`, setting `data-theme` and `color-scheme` before first paint.
  - [src/context/ThemeContext.tsx](src/context/ThemeContext.tsx) manages 2-way `light | dark` state, persists explicit user choices to `localStorage['nc-theme']`, follows OS `prefers-color-scheme` live until overridden, and applies a smooth transition (`document.startViewTransition` at 450 ms, falling back to a 400 ms `html.theme-transition` class; instant when `prefers-reduced-motion: reduce` is active).
  - [src/main.tsx](src/main.tsx) wraps the app in `<ThemeProvider>` and passes a warm dark `appearance` object to `<ClerkProvider>` when in dark mode (and `undefined` in light mode).
  - [src/components/shared/ThemeToggle.tsx](src/components/shared/ThemeToggle.tsx) provides a 2-way Sun/Moon cross-fading button placed in:
    - Public nav bar (desktop before "Log In", mobile next to the menu button) and floating top-right when `hideHeader` is true ([PublicLayout.tsx](src/components/layout/PublicLayout.tsx)).
    - Dashboard header bar on the right ([DashboardLayout.tsx](src/components/layout/DashboardLayout.tsx)).
    - Standalone auth pages without either layout ([LogoutPage.tsx](src/pages/auth/LogoutPage.tsx), [PostAuthPage.tsx](src/pages/auth/PostAuthPage.tsx), [PostSignupPage.tsx](src/pages/auth/PostSignupPage.tsx)).

## 2. Token Map (Light → Dark by Role)

### Surfaces
| Token (`--color-…`) | Light | Dark | Role |
|---|---|---|---|
| `canvas` | `#f9f7f5` | `#14110e` | Page / body backdrop |
| `app` | `#fffcf9` | `#17130f` | Dashboard shell backdrop |
| `surface` | `#ffffff` | `#201a16` | Primary cards, inputs, sidebar |
| `surface-raised` | `#fffdfb` | `#29221d` | Modals, toasts, chat pane |
| `surface-sunken` | `stone-50` | `#1b1612` | Subtle inset panels |
| `surface-muted` | `stone-100` | `#2a231e` | Hover / secondary pills |
| `surface-strong` | `stone-200` | `#372e28` | Progress tracks, dividers |
| `surface-hover` | `#fff5f2` | `#2e251f` | Sidebar nav hover |
| `surface-highlight` | `#fff9f5` | `#2b2119` | Unread notification row |
| `scrim` | `#000000` | `#000000` | Modal / drawer backdrop (with alpha) |
| `scrim-warm` | `#5d4037` | `#050302` | Confirm dialog backdrop (with alpha) |

### Text
| Token (`--color-…`) | Light | Dark | Role |
|---|---|---|---|
| `fg-strong` | `#432c24` | `#f3ebe5` | Headings, primary emphasis |
| `fg` | `#5d4037` | `#e6dbd2` | Default body text |
| `fg-muted` | `#8d6e63` | `#bba99c` | Secondary / supporting text |
| `fg-secondary` | `stone-600` | `#cbc1b9` | Neutral secondary text |
| `fg-tertiary` | `stone-500` | `#a99e96` | Neutral tertiary text |
| `fg-subtle` | `stone-400` | `#958a82` | Captions, placeholders, icons |
| `fg-disabled` | `stone-300` | `#645b54` | Disabled / empty states |
| `on-brand` | `#ffffff` | `#fffaf5` | Text/icons on filled buttons & badges |

### Borders
| Token (`--color-…`) | Light | Dark | Role |
|---|---|---|---|
| `line-warm` | `#5d4037` | `#f3e4d8` | Translucent warm borders (used with `/10`–`/25`) |
| `line` | `stone-200` | `#3a312b` | Default hairline borders |
| `line-subtle` | `stone-100` | `#2c2520` | Subtle row dividers |
| `line-strong` | `stone-300` | `#4b403a` | Emphasized input/card borders |
| `line-glass` | `#ffffff` | `#3a302a` | Glass card edges |

### Brand & Accents
| Token (`--color-…`) | Light | Dark | Role |
|---|---|---|---|
| `brand` | `#d4b69d` | `#cfae92` | Primary brand accent |
| `brand-strong` | `#c19f82` | `#dcc0a8` | Darker/hover brand accent & highlights |
| `brand-ink` | `#5d4037` | `#8a6a58` | Filled dark-brown CTA buttons |
| `brand-ink-hover` | `#432c24` | `#765846` | Hover state for `brand-ink` buttons |
| `brand-secondary` | `#a8d0e6` | `#8bb9d3` | Secondary pastel blue accent |
| `brand-tint-amber` | `#ffdac1` | `#a67a5b` | Warm amber tint / decorative gradient |
| `brand-tint-rose` | `#ffd1dc` | `#9e5f70` | Blush rose tint |
| `brand-tint-green` | `#b7d9ae` | `#5f8a56` | Success toast icon badge |
| `brand-tint-mint` | `#e5f5e4` | `#23362a` | Mint tint surface |
| `brand-tint-coral` | `#ff9aa2` | `#c4636c` | Error toast icon badge |
| `admin` | `#1a237e` | `#5563c1` | Admin role accent |

### Status & Category Ramps
- **Status ramps:** `success-*` (emerald), `warning-*` (amber), `danger-*` (red), `info-*` (sky), steps `50`–`950` plus `*-solid-hover` for solid-button hover states. In dark mode, `50`–`300` map to dark tinted surfaces, `400`–`600` stay mid-tone for icons and filled buttons, and `700`–`950` invert to readable light tints for text.
- **Category tags:** `tag-purple-*`, `tag-fuchsia-*`, `tag-pink-*`, `tag-indigo-*`, `tag-blue-*`, `tag-lime-*`, `tag-orange-*` (only the steps used in the app).
- **CSS-level variables:** `--glass-bg`, `--glass-bg-strong`, `--glass-border`, `--glass-border-strong`, `--shadow-card`, `--pattern-dot`, `--gradient-text-from`, `--gradient-text-to`.

## 3. Contrast Table (WCAG AA)
| Pair | Light Ratio | Dark Ratio | Notes |
|---|---|---|---|
| `fg` on `surface` | 9.32:1 (AAA) | 12.64:1 (AAA) | Primary card copy |
| `fg` on `canvas` | 8.72:1 (AAA) | 13.82:1 (AAA) | Page body copy |
| `fg-strong` on `surface` | 12.93:1 (AAA) | 14.60:1 (AAA) | Headings & emphasis |
| `fg-muted` on `surface` | 4.62:1 (AA) | 7.59:1 (AAA) | Secondary copy |
| `fg-muted` on `canvas` | 4.33:1 (AA large) | 8.30:1 (AAA) | Subtitles on page bg |
| `fg-subtle` on `surface` | 2.59:1 | 5.11:1 (AA) | Placeholders / muted icons (improved in dark) |
| `fg-subtle` on `canvas` | 2.42:1 | 5.59:1 (AA) | Placeholders / muted icons (improved in dark) |
| `on-brand` on `brand-ink` | 9.32:1 (AAA) | 4.73:1 (AA) | Filled dark-brown buttons |
| `on-brand` on `admin` | 13.24:1 (AAA) | 5.14:1 (AA) | Admin nav active & badges |
| `on-brand` on `danger-600` | 4.77:1 (AA) | 3.77:1 (AA large / UI) | Destructive CTA buttons (bold text) |
| `on-brand` on `success-600` | 3.65:1 (AA large) | 3.18:1 (AA large / UI) | Positive CTA buttons (bold text) |
| `on-brand` on `brand` | **1.91:1 (Fail)** | **2.00:1 (Fail)** | **Flagged (pre-existing)** — see below |

## 4. Files Touched
- **New files (2):** `src/context/ThemeContext.tsx`, `src/components/shared/ThemeToggle.tsx`
- **Core / Boot (3):** `index.html`, `src/index.css`, `src/main.tsx`
- **Tokenized components & pages (57):**
  - Layouts & shared (10): `components/layout/DashboardLayout.tsx`, `PublicLayout.tsx`, `components/shared/JobTracker.tsx`, `MessagesView.tsx`, `NotificationsView.tsx`, `SupportView.tsx`, `components/freelancer/FreelancerPortfolioSection.tsx`, `KycStatusBanner.tsx`, `components/auth/RoleGuard.tsx`, `context/NotifyContext.tsx`
  - Admin (11): Dashboard, DeletedUsers, Disputes, Finance, Jobs, Kyc, Notifications, Settings, Support, Users, ViewProfile
  - Auth (6): LoginPortal, Logout, PostAuth, PostSignup, Register, RoleLogin
  - Client (9): Dashboard, JobProposals, MyJobs, MyProfile, Settings, ViewFreelancer, FindFreelancer, Payment, PostJob
  - Freelancer (11): Earnings, FindJobs, Apply, Dashboard, MyProfile, Settings, ViewClient, ViewProposal, MyProposals, PublicFreelancerProfile, VerifyIdentity
  - Public & other (10): About, ComingSoon, Contact, Home, HowItWorks, Legal, Portfolio, Pricing, Services, `NotFoundPage.tsx`

## 5. Flagged Items Needing Design Eyes
1. **Pre-existing contrast issue (`text-on-brand` on `bg-brand`):** White text on `#d4b69d` (~1.91:1 light, ~2.00:1 dark) fails WCAG AA in both modes. The brand hue was preserved intentionally rather than shifting it silently; consider switching button text on `bg-brand` to `text-fg-strong` (or darkening the button fill) in a follow-up design pass.
2. **`public/logo.jpg`:** Has a baked-in light background inside the circular crop. Consider providing a transparent PNG/SVG or a dark-friendly variant.
3. **Browser visual walkthrough (not automated in this session):** Chrome DevTools MCP was unavailable during execution, so please visually inspect both modes and the ~0.4 s transition on:
   - Public routes: `/`, `/about`, `/pricing`, `/contact`, `/how-it-works`, `/services`, `/portfolio`
   - Auth routes (including Clerk `SignIn` / `SignUp` appearance): `/login`, `/login/client`, `/login/freelancer`, `/register`, `/logout`
   - Authenticated dashboards: `/client/dashboard`, `/freelancer/dashboard`, `/admin/dashboard` (and nested pages like Messages, JobTracker, Settings, KYC)

## 6. Ongoing Rule for New Components
> **Both modes are first-class.** Every new component or page in `Frontend/` must use semantic color tokens (`bg-surface`, `text-fg`, `border-line`, `bg-success-100`, etc.) rather than raw Tailwind palette classes (`bg-white`, `text-stone-*`, `bg-emerald-*`) or hex values. Any new color role must define both its light value in `@theme` and its dark value in `:root[data-theme="dark"]` inside `src/index.css`, or fail code review.
