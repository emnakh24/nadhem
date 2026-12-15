import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

const PARAM = "carte";

/** Carte ouverte dans le panneau de détail, portée par l'URL (?carte=42) : lien partageable, bouton retour. */
export function useCardParam(): [number | null, (id: number) => void, () => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(PARAM);
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : null;

  const open = useCallback(
    (cardId: number) =>
      setParams((p) => {
        const next = new URLSearchParams(p);
        next.set(PARAM, String(cardId));
        return next;
      }),
    [setParams],
  );
  const close = useCallback(
    () =>
      setParams((p) => {
        const next = new URLSearchParams(p);
        next.delete(PARAM);
        return next;
      }),
    [setParams],
  );
  return [id, open, close];
}
