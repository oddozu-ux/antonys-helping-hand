import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Section — consistent page section wrapper.
 *
 * Props:
 *  - id: anchor id (e.g. "services") — used by the header nav and aria-labelledby.
 *  - tone: background style.
 *      "gradient" (default) — soft mint-to-white gradient (.section-gradient)
 *      "soft"               — white-to-mint gradient (.section-gradient-soft)
 *      "white"              — plain white surface (bg-card)
 *      "mint"               — soft accent mint (#CDE8BF)
 *      "plain"              — page background (#F5FAF1)
 *  - containerClassName: extra classes for the inner max-width container.
 *  - className: extra classes for the <section> itself.
 *  - All other <section> props pass through — remember to give every section
 *    an accessible name: aria-labelledby="<heading-id>" or aria-label="...".
 */
export type SectionTone = "gradient" | "soft" | "white" | "mint" | "plain"

const toneClasses: Record<SectionTone, string> = {
  gradient: "section-gradient",
  soft: "section-gradient-soft",
  white: "bg-card",
  mint: "bg-accent",
  plain: "bg-background",
}

export type SectionProps = React.ComponentProps<"section"> & {
  tone?: SectionTone
  containerClassName?: string
}

export function Section({
  id,
  tone = "gradient",
  className,
  containerClassName,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      id={id}
      className={cn("w-full scroll-mt-24", toneClasses[tone], className)}
      {...props}
    >
      <div
        className={cn(
          "mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24",
          containerClassName
        )}
      >
        {children}
      </div>
    </section>
  )
}

/**
 * SectionHeading — eyebrow, title and intro for a section.
 *
 * Props:
 *  - id / headingId: id placed on the heading element (use the same value in
 *    the section's aria-labelledby).
 *  - eyebrow: small bold line above the title (optional).
 *  - title: the heading text (ReactNode).
 *  - intro / description: supporting paragraph under the title (optional;
 *    both names work, `intro` is preferred).
 *  - align: "left" (default) or "center".
 *  - as: heading tag, "h2" (default) or "h3". Never "h1" — the hero owns the h1.
 *  - className: extra classes on the wrapper.
 *  - titleClassName / introClassName: extra classes on the heading / paragraph.
 *
 * Renders a large (30px mobile → 36px+ desktop), bold (700) heading in
 * text-foreground, with the intro in text-muted-foreground (#3E5546, AA+).
 */
export type SectionHeadingProps = {
  id?: string
  headingId?: string
  eyebrow?: React.ReactNode
  title: React.ReactNode
  intro?: React.ReactNode
  description?: React.ReactNode
  align?: "left" | "center"
  as?: "h2" | "h3"
  className?: string
  titleClassName?: string
  introClassName?: string
}

export function SectionHeading({
  id,
  headingId,
  eyebrow,
  title,
  intro,
  description,
  align = "left",
  as = "h2",
  className,
  titleClassName,
  introClassName,
}: SectionHeadingProps) {
  const Tag = as
  const resolvedId = id ?? headingId
  const supporting = intro ?? description

  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      {eyebrow ? (
        <p className="mb-3 inline-flex items-center gap-2 text-base font-bold tracking-wide text-primary sm:text-lg">
          {eyebrow}
        </p>
      ) : null}
      <Tag
        id={resolvedId}
        className={cn(
          "text-balance font-bold tracking-tight text-foreground",
          as === "h2"
            ? "text-3xl leading-[1.15] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]"
            : "text-2xl leading-tight sm:text-3xl",
          titleClassName
        )}
      >
        {title}
      </Tag>
      {supporting ? (
        <p
          className={cn(
            "mt-4 text-lg leading-relaxed text-muted-foreground sm:text-xl",
            introClassName
          )}
        >
          {supporting}
        </p>
      ) : null}
    </div>
  )
}

export default Section
