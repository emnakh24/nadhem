import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { charteApi } from "@/api/charte";
import type { Charte, CharteRequest, ReponsesMethode } from "@/api/types";
import { useDebouncedValue } from "./useDebouncedValue";
import { qk } from "./keys";

export function useCharte(wsId: number) {
  return useQuery({
    queryKey: qk.charte(wsId),
    queryFn: ({ signal }) => charteApi.get(wsId, signal),
  });
}

/** Enregistrement progressif (tous champs facultatifs). */
export function useSaveCharte(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CharteRequest) => charteApi.save(wsId, body),
    onSuccess: (charte) => {
      qc.setQueryData<Charte>(qk.charte(wsId), charte);
      // L'échéance et la date de début influencent planning, simulation et synthèse
      void qc.invalidateQueries({ queryKey: qk.planning(wsId) });
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
  });
}

/** Retire les champs vides pour que la clé de cache reste stable. */
function normalize(req: CharteRequest): CharteRequest {
  const out: CharteRequest = {};
  for (const [k, v] of Object.entries(req) as [keyof CharteRequest, string | undefined][]) {
    if (typeof v === "string" && v.trim() !== "") out[k] = v;
  }
  return out;
}

/**
 * Score SMART en direct pendant la saisie (aide non bloquante, rien n'est enregistré).
 * Appelé avec debounce ; le résultat précédent reste affiché pendant le recalcul.
 */
export function useSmartCheck(draft: CharteRequest, delay = 500) {
  const debounced = useDebouncedValue(normalize(draft), delay);
  const payload = JSON.stringify(debounced);
  return useQuery({
    queryKey: qk.smart(payload),
    queryFn: () => charteApi.verifySmart(debounced),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
    meta: { toastOnBackgroundError: false },
  });
}

export function useRecommendMethode(wsId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ReponsesMethode) => charteApi.recommendMethode(wsId, body),
    onSuccess: (res, reponses) => {
      qc.setQueryData<Charte>(qk.charte(wsId), (old) =>
        old ? { ...old, methodeRecommandee: res.methode, justificationMethode: res.justification, reponses } : old,
      );
      void qc.invalidateQueries({ queryKey: qk.charte(wsId) });
      void qc.invalidateQueries({ queryKey: qk.synthese(wsId) });
    },
  });
}
