import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const badgeVariants = cva("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium [&_svg]:size-3.5 [&_svg]:shrink-0", {
  variants: {
    variant: {
      neutral: "bg-muted text-muted-foreground",
      soft: "bg-secondary text-secondary-foreground",
      primary: "bg-primary text-primary-foreground",
      outline: "border border-border text-foreground",
      accent: "bg-accent text-accent-foreground",
      vert: "bg-sante-vert-soft text-sante-vert",
      orange: "bg-sante-orange-soft text-sante-orange",
      rouge: "bg-sante-rouge-soft text-sante-rouge",
      "vert-solid": "bg-sante-vert text-sante-foreground",
      "orange-solid": "bg-sante-orange text-sante-foreground",
      "rouge-solid": "bg-sante-rouge text-sante-foreground",
    },
    size: {
      sm: "px-2 py-0.5 text-xs",
      md: "px-2.5 py-1 text-[0.8rem]",
    },
  },
  defaultVariants: { variant: "soft", size: "md" },
});

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
