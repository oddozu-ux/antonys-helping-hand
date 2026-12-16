import { Check } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/**
 * PricingSection1 — three simple plans for the snow-shovelling service.
 *
 * To change the plans, edit the `tiers` array below: names, prices, periods
 * and features are plain strings. The prices are sample rates — edit them here.
 *
 * Server Component: no hooks, no client-side JavaScript.
 * The popular plan is marked `popular: true`; it gets a visible "Most popular"
 * badge (text, never colour alone), a 2px primary-green border and a soft mint
 * background (#CDE8BF at 30%). Features use the darker muted colour (#3E5546)
 * at 18px so they stay easy to read for older visitors.
 */
type PricingTier = {
  id: string
  name: string
  price: string
  period: string
  features: string[]
  popular?: boolean
}

const tiers: PricingTier[] = [
  {
    id: "single-visit",
    name: "Single Visit",
    price: "$40",
    period: "/visit",
    features: ["Driveway and front steps cleared", "Salt/sand on request"],
  },
  {
    id: "seasonal-care",
    name: "Seasonal Care",
    price: "$150",
    period: "/month",
    popular: true,
    features: [
      "Automatic visits after every snowfall",
      "Driveway, steps and walkway",
      "Salting included",
      "Priority scheduling",
    ],
  },
  {
    id: "full-winter",
    name: "Full Winter Peace of Mind",
    price: "$380",
    period: "/season",
    features: [
      "Everything in Seasonal Care",
      "Roof-edge and mailbox clearing",
      "A weekly check-in call for seniors living alone",
    ],
  },
]

export function PricingSection1() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="section-gradient w-full scroll-mt-24"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-lg font-bold tracking-wide text-primary">
            Simple, honest pricing
          </p>
          <h2
            id="pricing-heading"
            className="text-balance text-3xl leading-[1.15] font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl lg:leading-[1.1]"
          >
            Clear prices. No surprises.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground sm:text-xl">
            No contracts. Cancel any time.
          </p>
        </div>

        <ul
          role="list"
          className="mt-12 grid list-none grid-cols-1 items-stretch gap-8 md:mt-16 md:grid-cols-3 md:gap-6 lg:gap-8"
        >
          {tiers.map((tier) => {
            const popular = tier.popular === true

            return (
              <li key={tier.id} className="flex">
                <Card
                  className={cn(
                    "h-full w-full gap-6 p-6 sm:p-8 md:p-6 lg:p-8",
                    popular &&
                      "border-2 border-primary bg-accent/30 shadow-md ring-0 md:-translate-y-3"
                  )}
                >
                  {/* Fixed-height slot keeps the plan names aligned across cards. */}
                  <div className="flex min-h-8 items-center">
                    {popular ? <Badge>Most popular</Badge> : null}
                  </div>

                  <h3 className="text-2xl leading-tight font-bold text-foreground">
                    {tier.name}
                  </h3>

                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                    <span className="text-5xl leading-none font-bold tracking-tight text-primary lg:text-6xl">
                      {tier.price}
                    </span>
                    <span className="text-lg font-semibold text-muted-foreground">
                      {tier.period}
                    </span>
                  </div>

                  <ul role="list" className="flex flex-col gap-3">
                    {tier.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-lg leading-relaxed text-muted-foreground"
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
                    className="mt-auto h-14 w-full px-5 text-center text-lg leading-snug whitespace-normal"
                  >
                    <a href="#contact">Book this plan</a>
                  </Button>
                </Card>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export default PricingSection1
