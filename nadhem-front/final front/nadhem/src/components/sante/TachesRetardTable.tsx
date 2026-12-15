import { CheckCircle2, Clock } from "lucide-react";
import type { TacheRetard } from "@/api/types";
import { formatDateShort, pluralJoursOuvres } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";

/** Tâches évaluées par la santé, les plus en retard d'abord. Le retard est une valeur du serveur (jours ouvrés). */
export function TachesRetardTable({ taches, limit }: { taches: TacheRetard[]; limit?: number }) {
  const sorted = [...taches].sort((a, b) => b.retardJours - a.retardJours || a.finPrevue.localeCompare(b.finPrevue));
  const rows = limit ? sorted.slice(0, limit) : sorted;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[34rem] text-sm">
        <caption className="sr-only">Tâches évaluées pour la santé du projet, classées par retard décroissant</caption>
        <thead className="bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Tâche</th>
            <th scope="col" className="px-4 py-3 font-semibold">Durée</th>
            <th scope="col" className="px-4 py-3 font-semibold">Fin prévue</th>
            <th scope="col" className="px-4 py-3 font-semibold">Fin réelle</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Retard</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} className="border-t">
              <th scope="row" className="px-4 py-3 text-left font-medium">{t.titre}</th>
              <td className="tabular px-4 py-3">{t.duree} j</td>
              <td className="tabular px-4 py-3">{formatDateShort(t.finPrevue)}</td>
              <td className="tabular px-4 py-3">{t.finReelle ? formatDateShort(t.finReelle) : <span className="text-muted-foreground">en cours</span>}</td>
              <td className="px-4 py-3 text-right">
                {t.retardJours > 0 ? (
                  <Badge variant="rouge" size="sm">
                    <Clock aria-hidden /> <span className="tabular">+{pluralJoursOuvres(t.retardJours)}</span>
                  </Badge>
                ) : (
                  <Badge variant="vert" size="sm">
                    <CheckCircle2 aria-hidden /> À l'heure
                  </Badge>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
