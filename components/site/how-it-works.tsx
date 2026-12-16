import { CalendarCheck, House, Snowflake } from "lucide-react"

import { Section, SectionHeading } from "@/components/site/section"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import { site } from "@/lib/site"

/** One icon per step, in order: book → shovel → walk out to a clear path. */
const stepIcons = [CalendarCheck, Snowflake, House] as const

/**
 * HowItWorks — three numbered steps on a soft mint-to-white gradient.
 * The step number is shown as a visible numeral (never colour alone) and the
 * ordered list gives assistive tech the same order.
 */
export default function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      tone="gradient"
      aria-labelledby="how-it-works-heading"
    >
      <SectionHeading
        id="how-it-works-heading"
        title="How it works"
        intro="Three easy steps to a clear path. No apps, no contracts, no blowers — just a neighbour with a red-handled shovel who shows up the day after snow."
      />

      <ol className="mt-10 grid list-none gap-6 md:grid-cols-3 lg:mt-12 lg:gap-8">
        {site.steps.map((step, index) => {
          const StepIcon = stepIcons[index % stepIcons.length]
          return (
            <li key={step.number} className="h-full">
              <Card className="h-full">
                <CardHeader className="gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-2xl leading-none font-bold text-primary-foreground">
                      {step.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-primary"
                    >
                      <StepIcon
                        className="size-8"
                        aria-hidden="true"
                        focusable="false"
                      />
                    </span>
                  </div>
                  <h3 className="text-2xl leading-snug font-bold text-foreground">
                    {step.title}
                  </h3>
                </CardHeader>
                <CardContent>
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
