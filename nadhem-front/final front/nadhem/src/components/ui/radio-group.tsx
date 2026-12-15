import { forwardRef, type ComponentPropsWithoutRef, type ElementRef, type ReactNode } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@/lib/cn";

export const RadioGroup = forwardRef<ElementRef<typeof RadioGroupPrimitive.Root>, ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>>(function RadioGroup({ className, ...props }, ref) {
  return <RadioGroupPrimitive.Root ref={ref} className={cn("grid gap-2", className)} {...props} />;
});

/** Option sous forme de carte cliquable (titre + description). Navigation aux flèches native. */
export const RadioCard = forwardRef<ElementRef<typeof RadioGroupPrimitive.Item>, ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & { title: ReactNode; description?: ReactNode }>(
  function RadioCard({ className, title, description, ...props }, ref) {
    return (
      <RadioGroupPrimitive.Item
        ref={ref}
        className={cn(
          "group flex w-full items-start gap-3 rounded-lg border bg-card p-3.5 text-left shadow-xs transition-[border-color,background-color,box-shadow] duration-fast",
          "hover:border-brand-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-[state=checked]:border-primary data-[state=checked]:bg-primary/5 data-[state=checked]:shadow-sm disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      >
        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 border-plum-300 transition-colors group-data-[state=checked]:border-primary dark:border-plum-600">
          <RadioGroupPrimitive.Indicator className="h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="space-y-0.5">
          <span className="block text-sm font-semibold">{title}</span>
          {description && <span className="block text-sm text-muted-foreground">{description}</span>}
        </span>
      </RadioGroupPrimitive.Item>
    );
  },
);

/** Contrôle segmenté compact (ex. probabilité 1 / 2 / 3). */
export const RadioSegment = forwardRef<ElementRef<typeof RadioGroupPrimitive.Item>, ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>>(function RadioSegment(
  { className, ...props },
  ref,
) {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "flex-1 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-fast",
        "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:shadow-sm disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
});
