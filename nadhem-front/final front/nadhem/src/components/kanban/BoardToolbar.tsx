import { Search, X } from "lucide-react";
import type { Membre, Priorite } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface BoardFilters {
  query: string;
  /** "all" | "me" | "none" | id de membre */
  assignee: string;
  priorite: "all" | Priorite;
}
export const EMPTY_FILTERS: BoardFilters = { query: "", assignee: "all", priorite: "all" };
export const filtersActive = (f: BoardFilters) => f.query.trim() !== "" || f.assignee !== "all" || f.priorite !== "all";

interface BoardToolbarProps {
  filters: BoardFilters;
  onChange: (f: BoardFilters) => void;
  membres: Membre[];
  visible: number;
  total: number;
}

export function BoardToolbar({ filters, onChange, membres, visible, total }: BoardToolbarProps) {
  const active = filtersActive(filters);
  return (
    <div role="search" aria-label="Filtrer les cartes" className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          placeholder="Rechercher une carte"
          aria-label="Rechercher une carte par titre ou description"
          className="h-10 pl-9"
        />
      </div>
      <Select value={filters.assignee} onValueChange={(v) => onChange({ ...filters, assignee: v })}>
        <SelectTrigger className="h-10 w-full sm:w-52" aria-label="Filtrer par personne assignée">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Toute l'équipe</SelectItem>
          <SelectItem value="me">Mes cartes</SelectItem>
          <SelectItem value="none">Non assignées</SelectItem>
          {membres.map((m) => (
            <SelectItem key={m.userId} value={String(m.userId)}>
              {m.nom}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={filters.priorite} onValueChange={(v) => onChange({ ...filters, priorite: v as BoardFilters["priorite"] })}>
        <SelectTrigger className="h-10 w-full sm:w-44" aria-label="Filtrer par priorité">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Toutes priorités</SelectItem>
          <SelectItem value="HAUTE">Priorité haute</SelectItem>
          <SelectItem value="MOYENNE">Priorité moyenne</SelectItem>
          <SelectItem value="BASSE">Priorité basse</SelectItem>
        </SelectContent>
      </Select>
      {active && (
        <>
          <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_FILTERS)}>
            <X aria-hidden /> Effacer
          </Button>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {visible} / {total} cartes · glisser-déposer suspendu pendant le filtrage
          </p>
        </>
      )}
    </div>
  );
}
