import { useQuery } from "@tanstack/react-query";
import { enseignantApi } from "@/api/enseignant";
import { qk } from "./keys";

/** Espaces où l'utilisateur est enseignant. */
export function useEspacesEnseignant() {
  return useQuery({
    queryKey: qk.enseignantEspaces,
    queryFn: ({ signal }) => enseignantApi.espaces(signal),
    select: (list) => [...list].sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
  });
}

export function useSynthese(wsId: number | null) {
  return useQuery({
    queryKey: qk.synthese(wsId ?? -1),
    queryFn: ({ signal }) => enseignantApi.synthese(wsId ?? -1, signal),
    enabled: wsId !== null,
  });
}
