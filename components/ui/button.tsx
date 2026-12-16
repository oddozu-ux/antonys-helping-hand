import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * Button — shadcn/ui button, sized for senior-friendly use.
 *
 * Every size is at least 52px tall with 18px+ text (WCAG 2.5.5 / 2.5.8 and the
 * site's own rule: buttons >= 52px tall, >= 18px text). Atkinson Hyperlegible
 * only ships 400 and 700, so buttons use font-bold (700).
 *
 * Variants: default (deep green, white text) · outline (white, green border)
 *           secondary (pale mint) · ghost · destructive · link
 * Sizes:    default (52px / 18px) · sm (52px / 18px, tighter padding)
 *           lg (60px / 20px) · icon / icon-sm / icon-xs (52px square)
 *           icon-lg (60px square)
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-lg font-bold whitespace-nowrap transition-colors duration-200 outline-none select-none focus-visible:border-ring disabled:pointer-events-none disabled:opacity-60 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-strong active:bg-primary-strong",
        outline:
          "border-2 border-primary bg-card text-primary hover:bg-accent hover:text-foreground active:bg-accent",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-accent active:bg-accent",
        ghost:
          "text-foreground hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "h-auto min-h-0 rounded-md px-0 text-primary underline underline-offset-4 hover:text-primary-strong",
      },
      size: {
        default: "min-h-[52px] gap-2.5 px-6 py-3 text-lg",
        sm: "min-h-[52px] gap-2 px-5 py-3 text-lg",
        lg: "min-h-[60px] gap-3 px-8 py-4 text-xl",
        xs: "min-h-[52px] gap-2 px-5 py-3 text-lg",
        icon: "size-[52px] p-0",
        "icon-xs": "size-[52px] p-0",
        "icon-sm": "size-[52px] p-0",
        "icon-lg": "size-[60px] p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
