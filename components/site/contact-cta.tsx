import { Clock, Mail, MapPin, Phone } from "lucide-react"

import { Section, SectionHeading } from "@/components/site/section"
import { site } from "@/lib/site"

const nextSteps = [
  {
    title: "Call or email",
    detail:
      "Tell Antony what needs clearing — a driveway, steps, a walkway or the whole property.",
  },
  {
    title: "We agree a time and a fair price",
    detail:
      "You'll always know the price before the work starts — no surprises.",
  },
  {
    title: "Your driveway, steps and walkway are cleared",
    detail:
      "Shovelled by hand the day after snow, with ice melt on the steps so nobody slips.",
  },
] as const

/**
 * ContactCta — the closing call-to-action.
 *
 * Large tap-to-call button (>= 64px tall, 20–24px bold text) beside a calm
 * outline email button, followed by "What happens next", hours and the
 * service area. Text colours are limited to foreground (#14261A), muted
 * (#3E5546) and primary (#1F5130) so every pair passes WCAG AA or better.
 */
export default function ContactCta() {
  return (
    <Section id="contact" tone="plain" aria-labelledby="contact-heading">
      <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-gradient-to-br from-accent/70 via-background to-white p-6 text-center sm:p-10">
        <SectionHeading
          id="contact-heading"
          align="center"
          title="Ready for a clear path?"
          intro="Call Antony for a free, friendly quote. If you reach voicemail, leave your name and number and we'll call you back."
        />

        <div className="mt-8 flex flex-col flex-wrap justify-center gap-4 sm:flex-row">
          <a
            href={site.phoneHref}
            className="inline-flex min-h-[64px] items-center justify-center gap-3 rounded-full bg-primary px-6 py-3 text-center text-xl font-bold text-primary-foreground transition-colors hover:bg-primary-strong sm:px-8 sm:text-2xl"
          >
            <Phone
              className="size-7 shrink-0"
              aria-hidden="true"
              focusable="false"
            />
            <span className="leading-tight">
              <span className="whitespace-nowrap">Call now:</span>{" "}
              <span className="whitespace-nowrap">{site.phoneDisplay}</span>
            </span>
          </a>
          <a
            href={`mailto:${site.email}`}
            className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 border-primary bg-card px-8 text-lg font-bold text-primary transition-colors hover:bg-accent hover:text-foreground"
          >
            <Mail
              className="size-6 shrink-0"
              aria-hidden="true"
              focusable="false"
            />
            <span>Email us</span>
          </a>
        </div>

        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          Or email{" "}
          <span className="font-bold text-foreground">{site.email}</span>
        </p>

        <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-left sm:p-6">
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            What happens next
          </h3>
          <ol role="list" className="mt-5 space-y-5">
            {nextSteps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold leading-none text-primary-foreground">
                  {index + 1}
                </span>
                <div className="space-y-1">
                  <p className="text-lg font-bold leading-snug text-foreground">
                    {step.title}
                  </p>
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 grid gap-4 text-left md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-foreground">
              <Clock
                className="size-6"
                aria-hidden="true"
                focusable="false"
              />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold text-foreground">Hours</p>
              <p className="text-lg leading-relaxed text-muted-foreground">
                {site.hours}
              </p>
              {site.hoursNote ? (
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {site.hoursNote}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-foreground">
              <MapPin
                className="size-6"
                aria-hidden="true"
                focusable="false"
              />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold text-foreground">Service area</p>
              <p className="text-lg leading-relaxed text-muted-foreground">
                {site.serviceArea}
              </p>
              {site.serviceAreaNote ? (
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {site.serviceAreaNote}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Section>
  )
}
