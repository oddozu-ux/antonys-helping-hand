# Antony Helping Hand — snow shovelling & snow removal website

A friendly, calm, mobile-first single-page site for a local hand-shovelling snow removal service, built so it is easy to read and use for older visitors and their families.

Built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui** (`Button`, `Card`, `Badge` in `components/ui/`), **lucide-react** icons, and **Atkinson Hyperlegible** via `next/font/google`.

## Quick start

```sh
npm install
npm run dev      # http://localhost:3000
```

Production build:

```sh
npm run build
npm run start
```

Lint and type-check:

```sh
npm run lint
npx tsc --noEmit
```

> If `npm` fails with an `EPERM` cache error on this machine, point the npm cache at a folder inside the project first:
> `npm_config_cache=.npm-cache npm install` (PowerShell: `$env:npm_config_cache = "$PWD\.npm-cache"`).

## Project layout

| Path | What it is |
| --- | --- |
| `app/layout.tsx` | `<html lang="en">`, skip-to-content link, Atkinson Hyperlegible font, page metadata/viewport |
| `app/page.tsx` | Page assembly: `Header` → `HeroSection` → `HowItWorks` → `Services` → `Pricing` → `Testimonials` → `Faq` → `ContactCta` → `Footer` |
| `app/globals.css` | Colour tokens, shadcn/Tailwind theme mapping, base type, focus ring, reduced-motion rules, gradient utilities |
| `lib/site.ts` | **Single source of truth** for all copy: contact details, nav, steps, services, pricing, testimonials, FAQs |
| `lib/utils.ts` | `cn()` class-name helper |
| `components/hero-section.tsx` | Landing hero demo (`EdgeBlurMarqueeHero` with the snow photos and call-to-action buttons) |
| `components/ui/pricing-section-1.tsx` | The pricing section (`PricingSection1`), rendered directly below Services; edit its `tiers` array at the top of the file to change plans, prices and features |
| `components/ui/edge-blur-marquee-hero.tsx` | The `EdgeBlurMarqueeHero` component |
| `components/ui/button.tsx`, `card.tsx`, `badge.tsx` | shadcn/ui components, sized for senior-friendly reading |
| `components/site/section.tsx` | Shared `Section` and `SectionHeading` helpers |
| `components/site/call-button.tsx` | Shared large tap-to-call `CallButton` |
| `components/site/header.tsx`, `how-it-works.tsx`, `services.tsx`, `testimonials.tsx`, `faq.tsx`, `contact-cta.tsx`, `footer.tsx` | Section components rendered by `app/page.tsx` (there is no `components/site/hero.tsx` — the hero lives in `components/hero-section.tsx`; `components/site/pricing.tsx` is the earlier pricing section, no longer rendered now that `PricingSection1` sits in the pricing slot) |
| `public/images/snow-1.png` … `snow-8.png` | Snow-shovelling photos used by the hero marquee (same-origin) |
| `legacy-static/` | The earlier plain HTML/CSS/JS version of the site, kept for reference (not used by the app) |

## Placeholder content — replace before going live

Everything editable lives in **`lib/site.ts`**. No real phone number, town, prices or reviews were supplied, so these are placeholders:

| What | Current placeholder | Where |
| --- | --- | --- |
| Phone (display) | `(555) 555-0123` | `site.phoneDisplay` |
| Phone (tap-to-call) | `tel:+15555550123` | `site.phoneHref` — use E.164 format, e.g. `tel:+16025550123` |
| Email | `hello@example.com` | `site.email` |
| Service area | "Maplewood" and nearby neighbourhoods | `site.serviceArea`, `site.serviceAreaNote`, `site.serviceAreas` |
| Hours | Mon–Sat, 7 am – 7 pm | `site.hours`, `site.hoursNote` |
| Prices | Driveway from $25 · Driveway + walkway from $45 · Whole property from $65 | `site.pricing` |
| Testimonials | Three sample reviews | `site.testimonials` — **sample copy written for layout only**, not real customers; replace with real reviews and permission before launch |
| Hero photos | `public/images/snow-1.png` … `snow-8.png` | `components/hero-section.tsx` (`rowImages`, with alt text) |

The hero's phone number and buttons read from `lib/site.ts` too, so changing the phone in one place updates every "Call now" / "Call us" button, the header, contact section and footer.

## Accessibility notes

This site targets WCAG 2.2 AA (and AAA for body text) with extra care for older users:

- **Colour tokens** (in `app/globals.css`, mapped to shadcn theme variables):
  - background `#F5FAF1`, surface/cards `#FFFFFF`
  - soft accent `#CDE8BF`, mid accent `#9ACB8F`
  - primary `#1F5130` with white text (9.22:1)
  - foreground `#14261A` (15.00:1 on background)
  - muted text `#3E5546` (7.65:1 on background, 6.99:1 on the muted surface)
  - ring/focus `#1F5130`
  - Do not put white text on `#CDE8BF` or `#9ACB8F` (1.32:1 / 1.86:1). Text on mint uses `#14261A`.
  - Never use lighter grey text than `#3E5546`.
- **Type**: body text is 18px with line-height 1.6; headings are bold (700) and large. Atkinson Hyperlegible was designed by the Braille Institute for low-vision readers; a system sans fallback is declared if the font cannot load.
- **Targets**: every button and CTA link is at least 52px tall with 18px+ text; icon-only controls are at least 52px square. The shared `Button` sizes (`default`, `sm`, `lg`, `xs`, `icon*`) already meet this.
- **Focus**: a global `:focus-visible` rule draws a 3px solid `#1F5130` outline with a 3px offset on every focusable element. Do not remove outlines in components.
- **Keyboard**: skip-to-content link is the first focusable element and targets `<main id="main-content">`; the mobile menu supports Enter/Escape and returns focus to its toggle; the FAQ accordion uses `aria-expanded`/`aria-controls`.
- **Motion**: `prefers-reduced-motion: reduce` disables transitions, animations and smooth scrolling globally.
- **Icons**: decorative lucide icons are `aria-hidden`; icons are never the only indicator of meaning (labels accompany them).
- **Landmarks**: one `<header>`, one `<main>`, one `<footer>`, labelled `<nav>` elements, every `<section>` named with `aria-labelledby`/`aria-label`, one `<h1>`.

If you change colours, re-check contrast for every text/background pair you introduce (WCAG AA needs 4.5:1 for normal text, 3:1 for large text and UI boundaries).

## Legacy static site

The earlier plain-HTML version of the site (`index.html`, `app.js`, `styles.css`, `assets/`, and its original README) is archived unchanged in **`legacy-static/`**. It is not part of the Next.js build and can be deleted once you no longer need it.
