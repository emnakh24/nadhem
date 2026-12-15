import { useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import type { SousTache } from "@/api/types";
import { useCreateSousTache, useDeleteSousTache, useSousTaches, useToggleSousTache, useUpdateSousTache } from "@/hooks/useSousTaches";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorBlock } from "@/components/layout/QueryState";

function SubtaskRow({ st, wsId, cardId, canWrite }: { st: SousTache; wsId: number; cardId: number; canWrite: boolean }) {
  const toggle = useToggleSousTache(wsId, cardId);
  const update = useUpdateSousTache(wsId, cardId);
  const remove = useDeleteSousTache(wsId, cardId);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(st.contenu);
  const id = `st-${st.id}`;

  const save = () => {
    const contenu = value.trim();
    if (contenu && contenu !== st.contenu) update.mutate({ id: st.id, body: { contenu, ordre: st.ordre } });
    else setValue(st.contenu);
    setEditing(false);
  };

  return (
    <li className="group/st flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted">
      <Checkbox id={id} checked={st.estFaite} disabled={!canWrite} onCheckedChange={() => toggle.mutate(st.id)} />
      {editing ? (
        <Input
          autoFocus
          value={value}
          maxLength={500}
          aria-label="Modifier la sous-tâche"
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") {
              setValue(st.contenu);
              setEditing(false);
            }
          }}
          className="h-8 flex-1"
        />
      ) : (
        <label htmlFor={id} className={cn("flex-1 cursor-pointer text-sm", st.estFaite && "text-muted-foreground line-through")}>
          {st.contenu}
        </label>
      )}
      {canWrite && !editing && (
        <span className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover/st:opacity-100 [@media(hover:none)]:opacity-100">
          <Button variant="ghost" size="icon-sm" aria-label={`Modifier « ${st.contenu} »`} onClick={() => setEditing(true)}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Supprimer « ${st.contenu} »`} onClick={() => remove.mutate(st.id)}>
            <Trash2 />
          </Button>
        </span>
      )}
    </li>
  );
}

/** Sous-tâches d'une carte : cases à cocher, ajout rapide, édition en place. */
export function SubtaskList({ wsId, cardId, canWrite }: { wsId: number; cardId: number; canWrite: boolean }) {
  const list = useSousTaches(wsId, cardId);
  const create = useCreateSousTache(wsId, cardId);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const items = list.data ?? [];
  const done = items.filter((s) => s.estFaite).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const contenu = draft.trim();
    if (!contenu) return;
    create.mutate({ contenu, ordre: items.length }, { onSuccess: () => setDraft("") });
  };

  return (
    <section aria-labelledby="st-title" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 id="st-title" className="font-display text-lg">
          Sous-tâches
        </h3>
        {items.length > 0 && (
          <span className="tabular text-sm text-muted-foreground">
            {done}/{items.length} faites
          </span>
        )}
      </div>
      {items.length > 0 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Avancement des sous-tâches">
          <div className="h-full rounded-full bg-accent transition-[width] duration-slow ease-out" style={{ width: `${pct}%` }} />
        </div>
      )}
      {list.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
        </div>
      ) : list.error ? (
        <ErrorBlock error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {items.map((st) => (
            <SubtaskRow key={st.id} st={st} wsId={wsId} cardId={cardId} canWrite={canWrite} />
          ))}
          {items.length === 0 && !adding && <li className="px-2 text-sm text-muted-foreground">Aucune sous-tâche. Découpe la carte en petites étapes cochables.</li>}
        </ul>
      )}
      {canWrite &&
        (adding ? (
          <form onSubmit={submit} className="flex items-center gap-2">
            <Input
              autoFocus
              value={draft}
              maxLength={500}
              aria-label="Nouvelle sous-tâche"
              placeholder="Nouvelle sous-tâche, puis Entrée"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setAdding(false)}
              className="h-9"
            />
            <Button type="submit" size="icon-sm" aria-label="Ajouter" loading={create.isPending} disabled={!draft.trim()}>
              {!create.isPending && <Check />}
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Fermer" onClick={() => setAdding(false)}>
              <X />
            </Button>
          </form>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus aria-hidden /> Ajouter une sous-tâche
          </Button>
        ))}
    </section>
  );
}
