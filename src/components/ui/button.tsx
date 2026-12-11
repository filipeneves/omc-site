import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap select-none border-[1.5px] transition-[background-color,border-color,color] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-hi disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Solid ink: the one action a panel asks for.
        default: "border-indigo-pale bg-primary text-primary-foreground hover:bg-[#4338ca] active:translate-y-px",
        // Inked outline; hover lays down a light tone.
        outline: "border-rule bg-slate-ground text-foreground hover:border-indigo-ink hover:tone-10",
        secondary: "border-rule bg-secondary text-secondary-foreground hover:border-indigo-ink",
        ghost: "border-transparent text-indigo-pale hover:border-rule hover:tone-10",
        destructive: "border-destructive bg-transparent text-destructive hover:bg-destructive/10",
        link: "border-transparent text-indigo-hi underline underline-offset-4 hover:text-white",
      },
      size: {
        default: "min-h-11 px-5",
        xs: "min-h-7 gap-1 px-2 text-xs",
        sm: "min-h-9 gap-1.5 px-3",
        lg: "min-h-12 px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-7",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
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
