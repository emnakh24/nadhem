import { useEffect } from "react";
import type { CouleurSante } from "@/api/types";
import { useUiStore } from "@/store/ui";

/** Annonce la santé du projet au fond tissu (le remet à neutre au démontage). */
export function useFabricMood(couleur: CouleurSante | null | undefined): void {
  const set = useUiStore((s) => s.setFabricMood);
  useEffect(() => {
    set(couleur ?? null);
    return () => set(null);
  }, [couleur, set]);
}

/** À utiliser par une scène 3D (R3F) : libère le contexte WebGL du tissu tant qu'elle est affichée. */
export function usePauseFabric(active: boolean): void {
  const set = useUiStore((s) => s.setFabricPaused);
  useEffect(() => {
    set(active);
    return () => set(false);
  }, [active, set]);
}
