import { useSyncExternalStore } from "react";
import { onReducedMotionChange, prefersReducedMotion } from "@/lib/motion";

/** Vrai si l'utilisateur préfère réduire les animations (réactif aux changements système). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => onReducedMotionChange(() => cb()),
    prefersReducedMotion,
    () => false,
  );
}
