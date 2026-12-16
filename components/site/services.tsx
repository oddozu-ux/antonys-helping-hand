import {
  CarFront,
  Check,
  DoorOpen,
  Footprints,
  Snowflake,
  type LucideIcon,
} from "lucide-react"

import { Section, SectionHeading } from "@/components/site/section"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import { site, type Service } from "@/lib/site"

/** Map the icon names suggested in lib/site.ts to lucide-react components. */
const serviceIcons: Record<string, LucideIcon> = {
  "car-front": CarFront,
  footprints: Footprints,
  "door-open": DoorOpen,
  snowflake: Snowflake,
}

function iconFor(service: Service): LucideIcon {
  return serviceIcons[service.icon] ?? Snowflake
}

/**
 * Services — four cards (driveway, walkway, front steps, snow removal & ice
 * melt) on a soft white-to-mint gradient. One column on phones, two columns
 * from sm up (a calm 2×2 grid on desktop) so every description and checklist
 * stays easy to read for older visitors.
 */
export default function Services() {
  return (
    <Section id="services" tone="soft" aria-labelledby="services-heading">
      <SectionHeading
        id="services-heading"
        title="Services"
        intro="Hand-shovelled, quiet and gentle on your lawn and walkway edges — with a clean edge every time."
      />

      <ul className="mt-10 grid list-none gap-6 sm:grid-cols-2 lg:mt-12 lg:gap-8">
        {site.services.map((service) => {
          const ServiceIcon = iconFor(service)
          return (
            <li key={service.id} className="h-full">
              <Card className="h-full">
                <CardHeader className="gap-4">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary"
                  >
                    <ServiceIcon
                      className="size-8"
                      aria-hidden="true"
                      focusable="false"
                    />
                  </span>
                  <h3 className="text-2xl leading-snug font-bold text-foreground">
                    {service.title}
                  </h3>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    {service.description}
                  </p>
                  {service.includes.length > 0 ? (
                    <div className="mt-auto border-t border-border pt-4">
                      <p className="mb-2 text-lg font-bold text-foreground">
                        Included
                      </p>
                      <ul className="flex flex-col gap-2">
                        {service.includes.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-lg leading-snug text-foreground"
                          >
                            <Check
                              className="mt-0.5 size-6 shrink-0 text-primary"
                              aria-hidden="true"
                              focusable="false"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
