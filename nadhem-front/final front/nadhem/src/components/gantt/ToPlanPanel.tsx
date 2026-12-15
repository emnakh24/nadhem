import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/api/client";
import type { CarteSansDuree } from "@/api/types";
import { useUpdatePlanning } from "@/hooks/usePlanning";
import { workspacePath } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const QUICK = [1, 2, 3, 5, 10] as const;

function ToPlanRow({ wsId, carte, canWrite }: { wsId: number; carte: CarteSansDuree; canWrite: boolean }) {
  const update = useUpdatePlanning(wsId);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  const submit = (duree: number) => {
    if (!Number.isInteger(duree) || duree < 1 || duree > 365) {
      setError("La durée doit être un nombre entier de jours ouvrés, entre 1 et 365.");
      return;
    }
    setError(null);
    setPending(duree);
    update.mutate(
      { cardId: carte.id, patch: { duree } },
      {
        onSuccess: () => toast.success(`« ${carte.titre} » planifiée sur ${duree} jour${duree > 1 ? "s" : ""} ouvré${duree > 1 ? "s" : ""}`),
        onError: (e) => setError(e instanceof ApiError ? e.message : errorMessage(e)),
        onSettled: () => setPending(null),
      },
    );
  };

  const errorId = `toplan-err-${carte.id}`;
  return (
    <li className="space-y-2 rounded-lg border bg-card px-4 py-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 truncate font-medium" title={carte.titre}>
          {carte.titre}
        </p>
        <Link
          to={`${workspacePath(wsId, "kanban")}?carte=${carte.id}`}
          className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ouvrir la carte <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      </div>

      {canWrite ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(Number(value));
          }}
        >
          <span id={`quick-${carte.id}`} className="text-sm text-muted-foreground">
            Durée :
          </span>
          <div role="group" aria-labelledby={`quick-${carte.id}`} className="flex flex-wrap gap-1.5">
            {QUICK.map((n) => (
              <Button key={n} type="button" variant="outline" size="sm" className="h-8 px-3" loading={pending === n} disabled={pending !== null} onClick={() => submit(n)}>
                {n} j
              </Button>
            ))}
          </div>
          <span className="text-sm text-muted-foreground" aria-hidden>
            ou
          </span>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={365}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={`Durée personnalisée en jours ouvrés pour « ${carte.titre} »`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            placeholder="autre"
            className="h-8 w-24"
          />
          <Button type="submit" size="sm" className="h-8" disabled={value === "" || pending !== null}>
            <CalendarPlus aria-hidden /> Planifier
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">Cette carte n'a pas encore de durée. Seuls les responsables et membres peuvent la planifier.</p>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}

/** Cartes sans durée : absentes du Gantt tant qu'elles n'en ont pas. Durée en un clic ou saisie libre (jours ouvrés). */
export function ToPlanPanel({ wsId, cartes, canWrite }: { wsId: number; cartes: CarteSansDuree[]; canWrite: boolean }) {
  if (cartes.length === 0) return null;
  return (
    <section aria-labelledby="aplanifier-titre" className="space-y-3">
      <div>
        <h2 id="aplanifier-titre" className="font-display text-lg">
          À planifier <span className="tabular text-muted-foreground">({cartes.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">Ces cartes n'apparaissent pas dans le Gantt tant qu'elles n'ont pas de durée. Les prédécesseurs déjà définis sont conservés.</p>
      </div>
      <ul className="grid gap-2 lg:grid-cols-2">
        {cartes.map((c) => (
          <ToPlanRow key={c.id} wsId={wsId} carte={c} canWrite={canWrite} />
        ))}
      </ul>
    </section>
  );
}
