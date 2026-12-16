"use client"

import { useEffect, useRef, useState } from "react"
import { Menu, Phone, Snowflake, X } from "lucide-react"

import { CallButton } from "@/components/site/call-button"
import { Button } from "@/components/ui/button"
import { site } from "@/lib/site"

const MENU_ID = "mobile-menu"
/** Desktop navigation and the full "Call now: (555) 555-0123" label appear from xl up. */
const DESKTOP_QUERY = "(min-width: 1280px)"

/**
 * Header — sticky top bar with the logo, desktop navigation, an always-visible
 * tap-to-call button and a large-target mobile menu.
 *
 * Layout notes (kept simple so nothing ever overflows at 375px):
 *  - Below lg the header is two rows: logo + Menu toggle, then a full-width
 *    "Call now" button.
 *  - From lg the call button joins the first row; from xl the six desktop
 *    navigation links also fit on that row.
 *  - The mobile menu is rendered in normal flow inside the sticky header, so
 *    the header stays usable while the menu is open.
 */
export default function Header() {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  // Escape closes the menu and returns focus to the toggle button.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        toggleRef.current?.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open])

  // If the viewport grows to the desktop layout, close the mobile menu so the
  // toggle's aria-expanded never disagrees with what is on screen.
  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY)
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  const closeMenu = () => setOpen(false)

  return (
    <header
      id="top"
      className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 lg:py-3 xl:flex-nowrap">
          {/* Logo — the only h1 lives in the hero; this is a plain link. */}
          <a
            href="#top"
            aria-label={`${site.name} — home`}
            onClick={closeMenu}
            className="order-1 flex min-h-[52px] min-w-0 flex-1 items-center gap-2 text-lg leading-tight font-bold text-foreground no-underline hover:text-primary xl:text-xl"
          >
            <Snowflake
              className="size-7 shrink-0 text-primary sm:size-8"
              aria-hidden="true"
              focusable="false"
            />
            <span className="min-w-0">{site.name}</span>
          </a>

          {/* Mobile menu toggle — large tap target with a visible text label. */}
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls={MENU_ID}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
            className="order-2 inline-flex min-h-[56px] shrink-0 items-center justify-center gap-1.5 rounded-full border-2 border-primary bg-card px-3 text-lg font-bold text-primary transition-colors duration-200 hover:bg-accent hover:text-foreground active:bg-accent sm:gap-2 sm:px-4 xl:hidden"
          >
            {open ? (
              <X className="size-6 shrink-0" aria-hidden="true" focusable="false" />
            ) : (
              <Menu className="size-6 shrink-0" aria-hidden="true" focusable="false" />
            )}
            <span>{open ? "Close" : "Menu"}</span>
          </button>

          {/* Always-visible tap-to-call button: full-width row on small screens,
              inline from lg, with the number always shown in the label. */}
          <div className="order-3 w-full lg:w-auto xl:order-4">
            <Button
              asChild
              className="min-h-[56px] w-full gap-2 rounded-full px-4 text-lg sm:gap-2.5 sm:px-6 lg:w-auto"
            >
              <a href={site.phoneHref}>
                <Phone className="size-6 shrink-0" aria-hidden="true" focusable="false" />
                <span>
                  Call now:{" "}
                  <span className="whitespace-nowrap">{site.phoneDisplay}</span>
                </span>
              </a>
            </Button>
          </div>

          {/* Desktop navigation — shown from xl so all six links fit on one row. */}
          <nav
            aria-label="Main navigation"
            className="order-5 hidden xl:order-3 xl:flex xl:shrink-0 xl:items-center xl:gap-0.5"
          >
            {site.nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[52px] items-center px-2 text-lg font-bold text-foreground no-underline underline-offset-4 transition-colors duration-200 hover:text-primary hover:underline"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Mobile menu — always in the DOM (hidden when closed) so
            aria-controls always resolves; large 56px links with text labels. */}
        <nav
          id={MENU_ID}
          aria-label="Mobile navigation"
          hidden={!open}
          className="border-t border-border pt-2 pb-4 xl:hidden"
        >
          <ul className="flex flex-col gap-1">
            {site.nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={closeMenu}
                  className="flex min-h-[56px] items-center rounded-xl px-4 text-xl font-bold text-foreground no-underline transition-colors duration-200 hover:bg-accent hover:text-accent-foreground"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <CallButton size="default" className="w-full px-4" />
          </div>
        </nav>
      </div>
    </header>
  )
}
