import { Check } from "lucide-react"

import { CallButton } from "@/components/site/call-button"
import { Section, SectionHeading } from "@/components/site/section"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * Pricing — three simple plans read from lib/site.ts.
 *
 * Server Component: no hooks, no client-side JavaScript.
 * Sample rates, documented in lib/site.ts and README.md.
 * The middle plan is marked `popular: true` in lib/site.ts; it is highlighted
 * with a "Most popular" badge (text, never colour alone), a stronger border
 * and a slight lift on wider screens.
 */
export default function Pricing() {
  return (
    <Section id="pricing" tone="gradient" aria-labelledby="pricing-heading">
      <SectionHeading
        id="pricing-heading"
        title="Pricing"
        intro="Simple, honest prices. No hidden fees — and you’ll always know the price before the work starts."
        align="center"
      />

      <ul
        role="list"
        className="mt-12 grid list-none grid-cols-1 items-stretch gap-6 md:mt-16 md:grid-cols-3 lg:gap-8"
      >
        {site.pricing.map((tier) => {
          const popular = tier.popular === true
          const ctaLabel = popular ? "Get a free quote" : "Ask about this plan"

          return (
            <li key={tier.id} className="flex">
              <Card
                className={cn(
                  "h-full w-full p-6 sm:p-8 md:p-6 lg:p-8",
                  popular &&
                    "border-2 border-primary shadow-md ring-1 ring-primary/30 md:-translate-y-3"
                )}
              >
                <div className="flex flex-col gap-2">
                  {/* Fixed-height slot keeps the three plan names aligned. The
                      badge always carries text, so colour is never the only cue. */}
                  <div className="flex min-h-8 items-center">
                    {popular ? <Badge>Most popular</Badge> : null}
                  </div>
                  <h3 className="text-2xl leading-tight font-bold text-foreground">
                    {tier.name}
                  </h3>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="text-lg font-bold text-primary">
                    {tier.unit}
                  </span>
                  <span className="text-5xl leading-none font-bold tracking-tight text-primary sm:text-6xl">
                    {tier.price}
                  </span>
                  <span className="text-lg text-muted-foreground">
                    per visit
                  </span>
                </div>

                <p className="text-lg leading-relaxed text-muted-foreground">
                  {tier.description}
                </p>

                <ul role="list" className="flex flex-col gap-3">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 text-lg leading-relaxed text-foreground"
                    >
                      <Check
                        className="mt-0.5 size-6 shrink-0 text-primary"
                        strokeWidth={2.5}
                        aria-hidden="true"
                        focusable="false"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  variant={popular ? "default" : "outline"}
                  className="mt-auto w-full px-5 py-3 text-center text-lg leading-snug whitespace-normal"
                >
                  <a href="#contact">
                    {ctaLabel}
                    <span className="sr-only"> — {tier.name}</span>
                  </a>
                </Button>
              </Card>
            </li>
          )
        })}
      </ul>

      <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <p className="text-lg leading-relaxed text-muted-foreground">
          Prices are a starting guide. Your final quote depends on snow depth and
          the size of your driveway. Call for a free quote — the price is always
          confirmed before any work starts.
        </p>
        <CallButton
          label="Call now"
          className="w-full px-5 text-center leading-snug whitespace-normal sm:w-auto"
        />
      </div>
    </Section>
  )
}
