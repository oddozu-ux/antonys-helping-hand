# Hero images

These eight PNGs are the site owner's own snow-shovelling photos, served same-origin
from `/images/...` so the WebGL hero can load them without CORS problems.
They are used by `components/hero-section.tsx` as the three drifting rows of the
landing-page hero (`components/ui/edge-blur-marquee-hero.tsx`).

| File | Size | Used in row | Alt text |
| --- | --- | --- | --- |
| `snow-1.png` | 500×280 | 1 (and again at the end of row 3) | Red shovel pushing fresh snow along a path |
| `snow-2.png` | 500×281 | 1 | Blue shovel lifting snow on a city sidewalk |
| `snow-3.png` | 500×333 | 1 | Red shovel clearing deep snow from above |
| `snow-4.png` | 500×333 | 2 | Person shovelling snow beside snowy evergreens |
| `snow-5.png` | 500×247 | 2 | Shovel in snow at golden sunset |
| `snow-6.png` | 500×333 | 2 | Worker in hi-vis clearing a snowy walkway |
| `snow-7.png` | 500×333 | 3 | Blue shovel with wooden handle on a driveway |
| `snow-8.png` | 500×327 | 3 | Person carrying a full shovel of snow outside a front door |

## Replacing a photo

Keep the same filename (`snow-1.png` … `snow-8.png`) so no code needs to change.
The alt text lives in `components/hero-section.tsx`; if a new photo shows something
different, update the matching alt text there too.

The hero cards are 360×270 (4:3) on desktop and 150×115 on phones, and the
component crops each photo with a centred "cover" fit. The current photos are
500 px wide with a wide aspect (about 1.5–2.0), so a strip is trimmed from the
left and right sides to fit the 4:3 card and they can look a little soft on
large high-density screens. For the sharpest result, replace them with the
original camera files at 1200×900 or larger in roughly 4:3 framing (subject
near the centre).

If a file is missing, the hero does not break: that card shows a plain grey cell
and the rest of the page works normally.
