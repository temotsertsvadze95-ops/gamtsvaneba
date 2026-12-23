import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide whitespace-nowrap backdrop-blur-sm [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-hairline text-foreground",
        green: "border-emerald-300/45 bg-emerald-400/10 text-emerald-200",
        lime: "border-lime/50 bg-lime/10 text-lime",
        amber: "border-orange-300/45 bg-orange-500/10 text-orange-100",
        red: "border-red-300/50 bg-red-500/15 text-red-100",
        stone: "border-hairline bg-white/5 text-foreground/90",
        blue: "border-sky-200/45 bg-sky-400/10 text-sky-100",
        strong: "border-foreground/70 bg-white/10 font-semibold text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
