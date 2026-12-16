# Verification plan — Antony Helping Hand

Owner: @verifier. Everything in `.test-out/` is verifier-owned; app source is never edited from here.

## Tooling actually available (probed 2026-12-16)

| Tool | Finding | Evidence |
|---|---|---|
| Node / npm | v24.20.0 / 11.19.0 | `node --version; npm --version` exit 0 |
| Playwright | 1.62.1 installed under `C:\Users\User\AppData\Roaming\npm\node_modules\omniroute\node_modules\playwright` (not in workspace `node_modules`) | `npm ls -g` shows `playwright@1.62.1` under omniroute |
| Chromium | `C:\Users\User\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe` (version 156.0.8078.4) | `launch OK version=156.0.8078.4` |
| Edge | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` | found |
| Launch from `pwsh` sandbox | **FAILS**: `browserType.launch: spawn EPERM` for both Playwright chromium and Edge (named pipes/child process blocked) | probe exit 1 |
| Launch from `node_repl` (outside sandbox) | **WORKS**: `pw.chromium.launch({ headless: true, executablePath: CHROME, args: ['--no-sandbox'] })` | probe printed `LAUNCH OK` |
| `node_repl` globals | no `process`, no global `WebSocket`; import modules with absolute paths; `require` via `module.createRequire('C:/Users/User/AppData/Roaming/npm/node_modules/omniroute/node_modules/')` | probe |
| Python | 3.13 present (not needed) | `Get-Command python` |

Decision: browser acceptance runs from `node_repl` via `.test-out/harness/browser-test.mjs`; all CLI gates run from `pwsh` with `$env:npm_config_cache = "C:\dsh site builder\.npm-cache"`.

## Harness files

- `.test-out/harness/contrast.mjs` — WCAG 2.x relative-luminance contrast for all spec token pairs (AA/AAA/UI), checks `:root` tokens in `app/globals.css` (exact hex + shadcn mapping), plus derived semantic pairs (`--secondary-foreground` on `--secondary`, etc.). `--json` output. Exit 0 = pass.
- `.test-out/harness/static-gate.mjs` — requirement gate over source + served HTML + built CSS:
  - A. Project setup: package.json deps (next/react/typescript/tailwindcss/lucide-react), App Router files, `components.json`, `components/ui/{button,card,badge}.tsx`, `lib/utils.ts` `cn`, lucide-react imports, `@/*` path mapping + all `@/` imports resolve, `@/components/ui` imports used.
  - B. Fonts: `next/font/google` Atkinson Hyperlegible / Nunito Sans, weights 400+700, `display: swap`, CSS variable wired on html/body, `--font-sans` in globals.css.
  - C. Theme/CSS: runs contrast.mjs; body font-size >= 18px, line-height >= 1.6; `:focus-visible` 3px solid outline in ring colour; `prefers-reduced-motion`; gradient rules; `--ring`.
  - D. Rendered HTML (`--base-url` or `--html`): lang=en, title, meta description/viewport, skip link is first focusable anchor and targets `<main id>`, header logo text + Call now + mobile toggle aria, section order header→hero→how-it-works→services→pricing→testimonials→faq→contact→footer (via id/aria-label), single h1, no skipped heading levels, tel link `tel:+15555550123` with visible `(555) 555-0123` and header presence, every `<section>` labelled, every `<nav>` named, img alt, svg aria-hidden, footer, FAQ aria-expanded/aria-controls, no lorem/TODO.
  - E. Served/built CSS: focus-visible outline, reduced-motion, body font-size, line-height.
  - Exit 0 = pass; prints `PASS/FAIL/WARN/INFO` with evidence; `--json`.
- `.test-out/harness/run-gates.mjs` — runs `npx tsc --noEmit`, `npm run lint` (if script exists), `npm run build`, contrast.mjs, static-gate.mjs; writes `.test-out/logs/<step>.log` and `.test-out/reports/gates-summary.json` with exact command + exit per step.
- `.test-out/harness/browser-test.mjs` — Playwright acceptance (runs from node_repl). Viewports: desktop 1280x900, mobile 390x844, 375x812. Per viewport:
  - V1 no horizontal overflow (scrollWidth vs innerWidth)
  - V2 computed body font-size >= 18px, line-height ratio >= 1.6, font-family
  - V3 computed contrast for every text-bearing element (effective background by walking ancestors, alpha blended, gradient approximated and flagged; large-text rule 3:1 else 4.5:1)
  - V4 no text < 16px (warn), V5 h1 unique/large/bold, h2 large/bold
  - V6 all buttons/CTA controls height >= 52px and font-size >= 18px; V6b links >= 18px (warn); V7 all controls >= 44x44 tap target
  - V8 tel link `tel:+15555550123` visible with `(555) 555-0123`, >= 52px, >= 18px
  - V9 sticky header stays at viewport top after scrollTo(0,1600); V9b header tel still visible after scroll
  - V10 header logo text, lucide svg icon, "Call now" tel button
  - M1–M7 mobile menu: toggle exists, >=52px target, click opens (`aria-expanded=true`, controlled panel visible), menu links >= 44px and >= 18px, Escape closes + focus returns to toggle, toggle open/close repeatedly, keyboard Enter opens; screenshot `screens/<vp>-menu-open.png`
  - K1 first Tab = skip link visible in viewport with 3px+ focus ring; K2 Enter moves to main; K3 Tab order walks all interactive elements, each with visible ring; K4 outline width >= 3px; K5 focused control in viewport
  - F1–F4 FAQ accordion: Enter opens (aria-expanded toggles, panel visible), Space closes, aria-controls ids resolve, role=region (native `<details>` fallback supported)
  - A1 no focusables inside aria-hidden; A2 landmarks header/main/footer/nav with nav accessible name; A3 svg aria-hidden/label
  - E1 no page errors, no unexpected >=400 responses, no console errors (expected 404 allowlist: favicon.ico, apple-touch-icon, icon.*, robots.txt, manifest.webmanifest, *.map in dev); E2 failed requests (warn)
  - R1/R2 prefers-reduced-motion emulation: no animations/transitions > 50ms, no smooth scroll; fresh context with reducedMotion=reduce
  - V11 no scroll-reveal text stuck hidden after scrolling through page
  - Screenshots: `<vp>-full.png` plus one per section (`<vp>-NN-<label>.png`), `<vp>-menu-open.png`. DOM measurements + computed styles are authoritative; screenshots are supplementary evidence.
  - Output: `.test-out/reports/browser-report.json` + formatted text.

## Commands

```powershell
# CLI gates (pwsh, workspace root)
$env:npm_config_cache = "C:\dsh site builder\.npm-cache"
node .test-out\harness\run-gates.mjs --base-url http://127.0.0.1:3100

# Server (managed background job, prod build)
$env:npm_config_cache = "C:\dsh site builder\.npm-cache"
npm run start -- -p 3100 -H 127.0.0.1
```

```js
// node_repl browser gate
const req = await import('node:module');
const pw = req.createRequire('C:/Users/User/AppData/Roaming/npm/node_modules/omniroute/node_modules/')('playwright');
const mod = await import('file:///C:/dsh%20site%20builder/.test-out/harness/browser-test.mjs');
const report = await mod.runBrowserTests({ pw, baseUrl: 'http://127.0.0.1:3100', outDir: 'C:/dsh site builder/.test-out' });
nodeRepl.write(mod.formatReport(report));
```

## Requirement → check map

| User requirement | Static gate | Browser gate |
|---|---|---|
| Next.js App Router, TS, Tailwind, shadcn/ui, components in /components/ui | A1–A8, A8b | — |
| `npx shadcn init` + button card badge + lucide-react | A3, A4-*, A6 | V10b (lucide svg in header) |
| Colour tokens as CSS vars mapped to shadcn theme | C1 (contrast.mjs), C7, E0–E4 | V3 computed contrast |
| Soft green gradients for section backgrounds | C6 | screenshots (visual) |
| Body >= 18px, line-height 1.6 | C2, C3, E3, E4 | V2 |
| Headings large and bold | D7, D17 | V5a, V5b |
| Buttons >= 52px tall, >= 18px text, generous spacing | C8/C9 heuristic | V6, V7, V8a |
| WCAG AA everywhere, AAA body where possible | C1, contrast.mjs | V3 |
| Visible focus states, full keyboard nav | C4, E1 | K1–K5 |
| Semantic HTML, aria-labels | D3, D4, D5c, D6, D7, D10, D11, D12, D13, D14, D15 | A1–A3 |
| Skip-to-content link | D3, D4 | K1, K2 |
| Respect prefers-reduced-motion | C5, E2 | R1, R2 |
| Never rely on colour alone; no tiny icons; no light-grey text | contrast.mjs FORBIDDEN pairs, V4 | V3, V4, V7 |
| Phone always visible as large tap-to-call button | D9a, D9b | V8a, V9b, V10c |
| Font Atkinson Hyperlegible / Nunito Sans via next/font | B1–B4 | V2 font-family |
| Section order header → Hero → How it works → Services → Pricing → Testimonials → FAQ → Contact/CTA → Footer | D6, D14 | sections screenshot list |
| Header: logo text + snowflake/heart-hand lucide icon + Call now + mobile menu with large tap targets | D5a–D5d | V10a–V10c, M1–M7, V9 |
| Warm, short, plain-language copy; placeholders documented | D16, D2a, D2b | — |
| Old static site archived under legacy-static/ | checked by lead/scaffold; verifier confirms directory + root has no old index.html | — |
| README documents placeholder phone/email/pricing/testimonials | read README.md at acceptance | — |

## Reporting rules

- Every PASS/FAIL report names the exact command and its exit status; failures go to the owning member on the board with file:line evidence, cc @lead.
- Expected 404s are labelled; any other console/page/HTTP error is a failure.
- Live pass runs from node_repl because Chromium launch is blocked in the pwsh sandbox (recorded above).
