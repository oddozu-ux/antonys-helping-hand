import { Clock, Mail, MapPin, Phone, Snowflake } from "lucide-react"

import { site } from "@/lib/site"

/**
 * Footer — semantic <footer> landmark.
 *
 * Logo text, a warm tagline, the section nav (Footer navigation), tap-to-call
 * and email links, hours, service area and the copyright line. No headings:
 * the logo is styled text so the page outline stays h1 → h2 → h3.
 */
export default function Footer() {
  // Static year (not `new Date()`): next.config.ts sets `cacheComponents: true`,
  // and Next 16 rejects `new Date()` while prerendering a Server Component.
  // Update this when the year changes.
  const year = 2026

  return (
    <footer className="border-t border-border bg-card/70">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-14">
        <div className="grid gap-10 md:grid-cols-2 md:gap-14">
          <div>
            <p className="flex items-center gap-3">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-foreground">
                <Snowflake
                  className="size-6"
                  aria-hidden="true"
                  focusable="false"
                />
              </span>
              <span className="text-2xl font-bold tracking-tight text-foreground">
                {site.name}
              </span>
            </p>

            <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
              {site.tagline} Friendly, hand-cleared snow shovelling for our
              neighbours.
            </p>

            <ul role="list" className="mt-6 space-y-3">
              <li>
                <a
                  href={site.phoneHref}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full border-2 border-primary bg-card px-5 text-lg font-bold text-primary transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Phone
                    className="size-5 shrink-0"
                    aria-hidden="true"
                    focusable="false"
                  />
                  <span>{site.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${site.email}`}
                  className="inline-flex min-h-[48px] items-center gap-2.5 text-lg font-semibold text-primary underline underline-offset-4 hover:text-primary-strong"
                >
                  <Mail
                    className="size-5 shrink-0"
                    aria-hidden="true"
                    focusable="false"
                  />
                  <span>{site.email}</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-lg leading-relaxed text-muted-foreground">
                <Clock
                  className="mt-1 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                  focusable="false"
                />
                <span>
                  <span className="font-bold text-foreground">Hours: </span>
                  {site.hours}
                </span>
              </li>
              <li className="flex items-start gap-2.5 text-lg leading-relaxed text-muted-foreground">
                <MapPin
                  className="mt-1 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                  focusable="false"
                />
                <span>
                  <span className="font-bold text-foreground">
                    Service area:{" "}
                  </span>
                  {site.serviceArea}
                </span>
              </li>
            </ul>
          </div>

          <div className="md:justify-self-end">
            <nav aria-label="Footer navigation">
              <ul
                role="list"
                className="grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3 md:grid-cols-2"
              >
                {site.nav.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="inline-flex min-h-[48px] min-w-[48px] items-center text-lg font-semibold text-primary underline-offset-4 hover:underline focus-visible:underline"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6">
          <p className="text-lg leading-relaxed text-muted-foreground">
            © {year} {site.name}. Made with care for our neighbours.
          </p>
        </div>
      </div>
    </footer>
  )
}
