import * as React from "react"
import { Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * CallButton — large, senior-friendly tap-to-call link.
 *
 * Renders a shadcn <Button asChild> wrapping <a href="tel:...">.
 * Always at least 52px tall with 18px+ text; the phone number is visible by
 * default. The Phone icon is decorative (aria-hidden) so screen readers hear
 * only the visible label, e.g. "Call now (555) 555-0123".
 *
 * Props:
 *  - label: text before the number. Default "Call now".
 *  - showNumber: show the phone number after the label. Default true.
 *  - variant: any shadcn Button variant ("default", "outline", "secondary", ...).
 *             Default "default" (deep green, white text).
 *  - size: any shadcn Button size. Default "lg" (60px tall, 20px text).
 *  - className: extra classes (e.g. "w-full sm:w-auto").
 *  - All other Button props pass through.
 */
export type CallButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "asChild" | "children"
> & {
  label?: React.ReactNode
  showNumber?: boolean
}

export function CallButton({
  label = "Call now",
  showNumber = true,
  variant = "default",
  size = "lg",
  className,
  ...props
}: CallButtonProps) {
  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={cn(
        "min-h-[52px] gap-2.5 rounded-full px-6 text-lg font-bold [&_svg]:size-5",
        className
      )}
      {...props}
    >
      <a href={site.phoneHref}>
        <Phone
          className="size-5 shrink-0"
          aria-hidden="true"
          focusable="false"
        />
        <span>
          {label}
          {showNumber ? (
            <>
              {" "}
              <span className="whitespace-nowrap">{site.phoneDisplay}</span>
            </>
          ) : null}
        </span>
      </a>
    </Button>
  )
}

export default CallButton
