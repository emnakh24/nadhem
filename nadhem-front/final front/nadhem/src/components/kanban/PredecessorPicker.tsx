import { useMemo, useState } from "react";
import { ChevronsUpDown, Link2, X } from "lucide-react";
import type { Card } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface PredecessorPickerProps {
  id?: string;
  cardId: number;
  value: number[];
  onChange: (ids: number[]) => void;
  cards: Card[];
  /** Cartes qui dépendent déjà (directement ou non) de cette carte : les choisir créerait une boucle. */
  blocked: Set<number>;
  disabled?: boolean;
}

/** Sélecteur multiple des prédécesseurs (recherche + cases à cocher), puces supprimables. */
export function PredecessorPicker({ id, cardId, value, onChange, cards, blocked, disabled }: PredecessorPickerProps) {
  const [query, setQuery] = useState("");
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => c.id !== cardId && (!q || c.titre.toLowerCase().includes(q)));
  }, [cards, cardId, query]);
  const toggle = (pid: number) => onChange(value.includes(pid) ? value.filter((v) => v !== pid) : [...value, pid]);

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Prédécesseurs sélectionnés">
          {value.map((pid) => (
            <li key={pid} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary py-1 pl-2.5 pr-1 text-sm text-secondary-foreground">
              <Link2 aria-hidden className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{byId.get(pid)?.titre ?? `Carte ${pid}`}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => toggle(pid)}
                  aria-label={`Retirer « ${byId.get(pid)?.titre ?? pid} »`}
                  className="grid h-5 w-5 place-items-center rounded-full hover:bg-plum-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-plum-800"
                >
                  <X aria-hidden className="h-3 w-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Popover onOpenChange={(o) => !o && setQuery("")}>
        <PopoverTrigger asChild>
          <Button id={id} variant="outline" size="sm" disabled={disabled} className="w-full justify-between font-normal">
            {value.length ? `${value.length} prédécesseur${value.length > 1 ? "s" : ""}` : "Choisir les tâches à terminer avant"}
            <ChevronsUpDown aria-hidden className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[22rem] p-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une carte" aria-label="Rechercher une carte" className="mb-2 h-9" />
          <ul data-lenis-prevent className="max-h-64 space-y-0.5 overflow-y-auto" aria-label="Cartes de l'espace">
            {options.map((c) => {
              const isBlocked = blocked.has(c.id) && !value.includes(c.id);
              const optId = `pred-${cardId}-${c.id}`;
              return (
                <li key={c.id} className="flex items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted">
                  <Checkbox id={optId} checked={value.includes(c.id)} disabled={isBlocked} onCheckedChange={() => toggle(c.id)} className="mt-0.5" />
                  <label htmlFor={optId} className="flex-1 cursor-pointer text-sm leading-snug">
                    {c.titre}
                    {isBlocked && <span className="block text-xs text-muted-foreground">Dépend déjà de cette carte : créerait une boucle</span>}
                  </label>
                </li>
              );
            })}
            {options.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">Aucune carte trouvée.</li>}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
