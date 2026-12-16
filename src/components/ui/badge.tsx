import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "text-foreground",
        green: "border-transparent bg-emerald-100 text-emerald-800",
        lime: "border-transparent bg-lime-100 text-lime-800",
        amber: "border-transparent bg-amber-100 text-amber-800",
        red: "border-transparent bg-red-100 text-red-800",
        stone: "border-transparent bg-stone-200 text-stone-700",
        blue: "border-transparent bg-sky-100 text-sky-800",
        strong: "border-stone-500 bg-background font-semibold text-stone-900",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
