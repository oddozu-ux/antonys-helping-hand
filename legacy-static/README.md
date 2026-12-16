# [BUSINESS NAME] — snow shoveling one-page site

A single-page static website for a small residential snow-shoveling business in
[TOWN]. Hand shoveling only, cleared the day after it snows. No build step, no
dependencies, no frameworks — three files plus an optional video clip.

## Open it

Just double-click `index.html` (works straight from disk). To preview with a
local server instead:

```sh
# in this folder
python -m http.server 8000
# then open http://localhost:8000
```

A server is slightly more reliable for video seeking, but the page works either way.

## Replace the placeholders

Search-and-replace these across the files (the comment at the top of `index.html`
lists the same set):

| Placeholder | Where | Notes |
| --- | --- | --- |
| `[BUSINESS NAME]` | `index.html` (title, meta/OG tags, header, footer, `aria-label`s) | |
| `[TOWN]` | `index.html` (hero, service area, footer, meta) **and `app.js`** (email subject, near line 697) | the only placeholder still hardcoded in JS |
| `(555) 555-0123` | `index.html` (quote section, footer, and the `<noscript>` notice) | display text appears 4 times; there are 3 `tel:` links. `app.js` reads the text from the first `tel:` link for the form error message; has a literal fallback |
| `tel:+15555550123` | `index.html` (3 links) | use your own number in E.164 form, e.g. `tel:+16025550123` |
| `sms:+15555550123` | `index.html` (`#textInstead` link) | `app.js` reads it from the first `sms:` link; "Text me instead" opens the SMS app with the request pre-filled as the message body where supported |
| `hello@example.com` | `index.html` (3 `mailto:` links + `#sendEmail`, one inside the `<noscript>` notice) | `app.js` reads it from the first `mailto:` link for the success panel's "Send by email" |
| `$25` / `$45` / `$65` | `index.html` pricing cards (search `plan__amount`) | sample rates; plan names and feature lists are there too |
| Service-area list | `index.html` `ul.area__list` (search `Downtown [TOWN]`) and footer "about 15 minutes" | neighborhoods, route time |
| Hours & map label | `index.html` "7am–7pm" and "~15 min route" | |

`app.js` and `styles.css` also mention `[BUSINESS NAME]` / `[TOWN]` in their top
comments — harmless, but easy to tidy. The footer year updates itself.

Colors live in the CSS custom properties at the top of `styles.css` (`--red`,
`--ice-*`, `--ink`, `--font`).

## Import the video clip

Drop the clip into `assets/` as **`assets/shovel.mp4`** (H.264, plays everywhere)
or **`assets/shovel.webm`**. Nothing else to wire up:

- `index.html` has a `<video>` behind the placeholder scene with both sources
  (webm first, then mp4); the browser uses whichever it supports and can load.
- `app.js` adds `.has-video` to the stage once the clip actually loads, which
  hides the built-in SVG scene and the "Video placeholder" badge. If neither
  file exists (or both fail to load), the SVG placeholder animation stays.
- On tap the clip restarts from the beginning and plays once. When it ends the
  video is left on its last frame (the snowball); the next tap replays it.
  If `play()` is rejected (autoplay policy, codec problem) or the file breaks
  mid-play, `app.js` falls back to the built-in placeholder clip.
- The video is `muted playsinline`, so mobile browsers allow the tap-triggered
  playback. **Remove `muted`** in `index.html` if your clip has sound you want
  heard — but note some mobile browsers block unmuted playback; `app.js` catches
  a rejected `play()` and falls back to the placeholder clip.

Tips: keep it short (3–8 s) and small (under ~3 MB); the stage is 4:3 and the
clip is cropped with `object-fit: cover`, so keep the snowball near the center
of the final frame. If only one file exists, the missing one may show a 404 in
the console — harmless. More detail in `assets/README.md`.

## Tap interaction

The hero stage is one `<button id="shovelStage">`, so mouse, touch and keyboard
(Enter/Space) all work. Each tap:

1. adds a ripple, increments the counter ("N snowballs" badge on the stage) and
   appends a snowball to the row along the bottom of the hero (as many as fit
   the row's width, up to 14, then a "+N" chip);
2. plays the clip — the real video if loaded, otherwise the built-in 1.65 s CSS
   shovel-and-snow animation, which ends on the snowball;
3. on the **3rd tap** fades in the "Get a free quote" button (`#heroQuote`) in
   place of the "Tap 3 times to unlock a free quote." hint, and announces it
   through a polite live region.

The tap count is stored in `sessionStorage` (`shovel-taps-v1`), so a refresh in
the same tab keeps the count and the unlocked button. After 3 taps it stays
unlocked. With `prefers-reduced-motion`, the placeholder shows the frozen
snowball immediately instead of animating, the real clip is paused on its last
frame instead of playing, and no ripple is drawn.

## Quote form

The form (`#quoteForm`) validates in the browser — name, phone (10 digits, or
11 starting with `1`), address, and at least one "What needs shoveling?" box
— with inline errors and `aria-invalid`. A hidden honeypot field (`company`)
silently ignores bots.

**Without a backend** (the default, `data-endpoint=""`): nothing is sent
anywhere. A valid submit hides the form and shows the success panel with:

- **Send by email** — `mailto:` to your email with the request pre-filled as
  subject and body;
- **Copy details** — copies the request text (falls back to a prompt if the
  clipboard API is unavailable);
- **Text me instead** — opens the SMS app to your number with the request
  pre-filled as the message body (`?body=`, where the device supports it);
- **Edit my request** — returns to the form with entries intact.

So the owner receives requests by email or text, or the visitor copies them.

**With a real endpoint**: put a URL in `data-endpoint` on the form in
`index.html`, e.g. `data-endpoint="https://formspree.io/f/xxxxxxx"` (or your own
handler). `app.js` then `POST`s JSON `{ name, phone, address, needs, notes }`
  with `Content-Type: application/json` and `Accept: application/json`; a 2xx
  response shows the same success panel, and a network error, timeout (15 s) or
  non-2xx shows a message asking the visitor to call or text instead. A
  cross-origin endpoint must allow CORS (Formspree does). The pricing cards' "Request a … quote" links
(`data-preset="walkway" | "driveway" | "all"`) pre-check the matching boxes
and scroll to the form.

## Accessibility & performance

- No external requests: no fonts, CDNs, images or libraries. Icons are one
  inline SVG sprite, the favicon is a data URI, and the type is the system font
  stack.
- Skip link (focuses `<main tabindex="-1">`), landmark sections with labelled
  headings, native `<button>` / `<label>` / `<fieldset>` markup, visible
  `:focus-visible` styles, and focus moved to the success panel heading and to
  in-page link targets.
- `prefers-reduced-motion`: snowfall stops (static flakes), scroll reveal is
  skipped, the placeholder animation is disabled, smooth scrolling and smooth
  `scrollIntoView` become instant.
- The falling-snow canvas draws ~26–84 flakes (capped device pixel ratio 2),
  pauses when the tab is hidden, and is `aria-hidden`.
- JavaScript disabled: the hero's "Get a free quote" button is shown, the tap
  hint and form submit button are hidden, a short notice before the form points
  to the phone and email links, and navigation works. Without JS the form has
  no validation or submit path, so those contact links are the fallback.

## File map

| File | Purpose |
| --- | --- |
| `index.html` | All markup: nav, hero (video + placeholder SVG, counter, snowball row, CTA), How it works, Services, Pricing, Service area, Quote form, footer. |
| `styles.css` | All styling: tokens, layout, responsive rules, placeholder animation, reduced-motion rules. |
| `app.js` | Vanilla JS: snowfall canvas, tap interaction, video detection, pricing presets, quote form, focus handling, scroll reveal. |
| `assets/README.md` | Short note on importing the video clip. |
| `assets/shovel.mp4` / `assets/shovel.webm` | Your clip (optional — add one). |
| `README.md` | This file. |
