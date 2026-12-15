import { useEffect } from "react";
import { startSmoothScroll } from "@/lib/smooth-scroll";

/** Active le défilement fluide tant que le composant est monté. */
export function useSmoothScroll(): void {
  useEffect(() => startSmoothScroll(), []);
}
