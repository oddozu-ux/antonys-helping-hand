import { Star } from "lucide-react"

import { Section, SectionHeading } from "@/components/site/section"
import { Card } from "@/components/ui/card"
import { site } from "@/lib/site"

/* Sample testimonials — replace with real reviews in lib/site.ts */

/**
 * StarRating — five decorative stars plus a visible text label.
 * The stars are hidden from assistive technology; the text "5 out of 5 stars"
 * carries the meaning so the rating never depends on icons or colour alone.
 */
function StarRating({ rating }: { rating: number }) {
  const filled = Math.min(5, Math.max(0, Math.round(rating)))

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((index) => (
          <Star
            key={index}
            className={
              index < filled
                ? "size-6 fill-current text-primary"
                : "size-6 fill-none text-muted-foreground"
            }
            strokeWidth={2}
            aria-hidden="true"
            focusable="false"
          />
        ))}
      </span>
      <span className="text-lg font-bold text-foreground">
        {rating} out of 5 stars
      </span>
    </div>
  )
}

/**
 * Testimonials — three sample reviews read from lib/site.ts.
 *
 * Server Component: no hooks, no client-side JavaScript.
 * Each review is marked up as a figure with a blockquote and figcaption.
 */
export default function Testimonials() {
  return (
    <Section
      id="testimonials"
      tone="soft"
      aria-labelledby="testimonials-heading"
    >
      <SectionHeading
        id="testimonials-heading"
        title="What neighbours say"
        intro="A few kind words from people nearby."
        align="center"
      />

      <ul
        role="list"
        className="mt-12 grid list-none grid-cols-1 items-stretch gap-6 md:mt-16 md:grid-cols-3 lg:gap-8"
      >
        {site.testimonials.map((testimonial) => (
          <li key={testimonial.name} className="flex">
            <Card className="h-full w-full p-6 sm:p-8 md:p-6 lg:p-8">
              <figure className="flex flex-1 flex-col gap-5">
                <StarRating rating={testimonial.rating} />

                <blockquote className="text-xl leading-relaxed text-foreground">
                  <p>
                    &ldquo;{testimonial.quote}&rdquo;
                  </p>
                </blockquote>

                <figcaption className="mt-auto flex flex-col gap-1 border-t border-border pt-5">
                  <span className="text-lg font-bold text-foreground">
                    {testimonial.name}
                  </span>
                  <span className="text-lg leading-snug text-muted-foreground">
                    {testimonial.role} &middot; {testimonial.location}
                  </span>
                </figcaption>
              </figure>
            </Card>
          </li>
        ))}
      </ul>

      <p className="mx-auto mt-10 max-w-2xl text-center text-lg leading-relaxed text-muted-foreground">
        Every visit comes with a friendly wave and a clear path.
      </p>
    </Section>
  )
}
