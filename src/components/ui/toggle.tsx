import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Toggle as TogglePrimitive } from "radix-ui"

const toggleVariants = cva(
  // A tone step: off is bare, hover lays a light tone, on is dense tone with the cut corner.
  "relative inline-flex items-center justify-center gap-2 border-[1.5px] border-rule bg-slate-ground text-sm font-semibold whitespace-nowrap text-mute transition-[background-color,border-color,color] duration-150 ease-out outline-none hover:text-foreground hover:tone-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-hi disabled:pointer-events-none disabled:opacity-50 data-[state=on]:border-indigo-ink data-[state=on]:text-white data-[state=on]:bg-[#1c2033] data-[state=on]:tone-10 data-[state=on]:cut [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "",
        outline: "",
      },
      size: {
        default: "min-h-11 min-w-11 px-3",
        sm: "min-h-9 min-w-9 px-2",
        lg: "min-h-12 min-w-12 px-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
