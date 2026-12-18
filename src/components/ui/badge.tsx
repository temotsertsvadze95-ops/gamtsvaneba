import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-full border px-2.5 backdrop-blur-sm py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "text-foreground",
        green: "border-transparent bg-emerald-400/20 text-emerald-300",
        lime: "border-transparent bg-lime/20 text-lime",
        amber: "border-transparent bg-amber-400/20 text-amber-200",
        red: "border-transparent bg-red-500/20 text-red-200",
        stone: "border-transparent bg-white/15 text-white/85",
        blue: "border-transparent bg-sky-400/20 text-sky-200",
        strong: "border-white/40 bg-white/10 font-semibold text-white",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
