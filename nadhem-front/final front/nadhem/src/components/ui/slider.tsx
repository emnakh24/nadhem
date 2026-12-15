import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/cn";

interface SliderProps extends ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  /** Libellé lu par les lecteurs d'écran pour la poignée (obligatoire : un curseur sans nom est inutilisable). */
  thumbLabel: string;
}

/** Curseur à une poignée : piste douce, remplissage primaire, poignée à halo de focus. Clavier : flèches, Début, Fin, PageUp/PageDown. */
export const Slider = forwardRef<ElementRef<typeof SliderPrimitive.Root>, SliderProps>(function Slider({ className, thumbLabel, ...props }, ref) {
  return (
    <SliderPrimitive.Root ref={ref} className={cn("relative flex h-8 w-full touch-none select-none items-center", className)} {...props}>
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-muted shadow-[inset_0_1px_2px_rgb(var(--plum-950)/0.12)]">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={thumbLabel}
        className={cn(
          "block h-6 w-6 rounded-full border-2 border-primary bg-card shadow-md",
          "transition-[transform,box-shadow] duration-fast ease-out hover:scale-110 active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-55",
        )}
      />
    </SliderPrimitive.Root>
  );
});
