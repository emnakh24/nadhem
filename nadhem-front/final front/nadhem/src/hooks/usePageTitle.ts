import { useEffect } from "react";

/** Titre de l'onglet : « Kanban · PFE — Covoiturage · nadhem ». */
export function usePageTitle(...parts: (string | null | undefined)[]): void {
  const title = [...parts.filter((p): p is string => Boolean(p)), "nadhem"].join(" · ");
  useEffect(() => {
    document.title = title;
  }, [title]);
}
