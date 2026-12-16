"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"

import { Section, SectionHeading } from "@/components/site/section"
import { site } from "@/lib/site"

/**
 * FAQ — accessible, single-open accordion.
 *
 * Each question is a native <button> with aria-expanded and aria-controls,
 * so mouse, touch, Enter and Space all work without extra key handlers.
 * The answer panel is a labelled region that is removed from the
 * accessibility tree with the `hidden` attribute while closed.
 *
 * All items start closed: the first press of Enter opens the first answer.
 *
 * DOM ids (stable — used by the verification harness):
 *   trigger:  faq-trigger-<faq.id>   e.g. faq-trigger-faq-book
 *   panel:    faq-panel-<faq.id>     e.g. faq-panel-faq-book
 */
export default function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <Section
      id="faq"
      tone="gradient"
      aria-labelledby="faq-heading"
      containerClassName="max-w-[884px]"
    >
      <SectionHeading
        id="faq-heading"
        align="center"
        title="Frequently asked questions"
        intro="Straight answers to the questions we hear most. Still not sure? Call or email — we're happy to help."
      />

      <div className="mx-auto mt-10 flex max-w-[820px] flex-col gap-4">
        {site.faqs.map((faq, index) => {
          const isOpen = openIndex === index
          const triggerId = `faq-trigger-${faq.id}`
          const panelId = `faq-panel-${faq.id}`

          return (
            <div key={faq.id}>
              <button
                type="button"
                id={triggerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex min-h-[60px] w-full items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-4 text-left text-lg font-semibold text-foreground transition-colors hover:bg-accent/40 sm:px-6 sm:text-xl"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  focusable="false"
                  className={`size-7 shrink-0 text-primary motion-safe:transition-transform motion-safe:duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                hidden={!isOpen}
                className="px-4 pb-5 pt-4 sm:px-6"
              >
                <p className="text-lg leading-relaxed text-foreground">
                  {faq.answer}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}
