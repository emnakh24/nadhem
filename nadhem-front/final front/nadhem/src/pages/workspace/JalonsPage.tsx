import { useState } from "react";
import { Flag, Plus } from "lucide-react";
import type { Jalon } from "@/api/types";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useDeleteJalon, useJalons } from "@/hooks/useJalons";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyBlock, ErrorBlock } from "@/components/layout/QueryState";
import { JalonDialog } from "@/components/milestones/JalonDialog";
import { JalonTimeline } from "@/components/milestones/JalonTimeline";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";

function Stat({ label, value, tone }: { label: string; value: number; tone?: "vert" | "rouge" }) {
  return (
    <div className="rounded-xl border bg-card px-5 py-4 shadow-xs">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`tabular font-display text-display-sm ${tone === "vert" ? "text-sante-vert" : tone === "rouge" ? "text-sante-rouge" : ""}`}>{value}</dd>
    </div>
  );
}

export function JalonsPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Jalons", useWorkspaceStore((s) => s.nom));
  const { canWrite } = usePermissions();
  const jalons = useJalons(wsId);
  const remove = useDeleteJalon(wsId);
  const [editing, setEditing] = useState<Jalon | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<Jalon | null>(null);
  const list = jalons.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Étapes clés"
        title="Jalons"
        description="Les statuts (à venir, atteint, en retard) sont calculés par le serveur à partir des dates."
        actions={
          canWrite && (
            <Button onClick={openCreate}>
              <Plus aria-hidden /> Nouveau jalon
            </Button>
          )
        }
      />

      {jalons.isLoading ? (
        <div className="space-y-4" role="status">
          <span className="sr-only">Chargement des jalons</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : jalons.error ? (
        <ErrorBlock error={jalons.error} onRetry={() => void jalons.refetch()} />
      ) : list.length === 0 ? (
        <EmptyBlock
          title="Aucun jalon pour l'instant"
          description="Pose les grandes étapes du projet : validation de la charte, maquettes, MVP, soutenance…"
          action={
            canWrite && (
              <Button onClick={openCreate}>
                <Flag aria-hidden /> Créer le premier jalon
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-8 xl:grid-cols-[1fr_260px]">
          <JalonTimeline
            wsId={wsId}
            jalons={list}
            canWrite={canWrite}
            onEdit={(j) => {
              setEditing(j);
              setDialogOpen(true);
            }}
            onDelete={setDeleting}
          />
          <dl className="grid grid-cols-2 gap-3 self-start xl:sticky xl:top-24 xl:grid-cols-1">
            <Stat label="Jalons" value={list.length} />
            <Stat label="Atteints" value={list.filter((j) => j.statut === "ATTEINT").length} tone="vert" />
            <Stat label="En retard" value={list.filter((j) => j.statut === "EN_RETARD").length} tone="rouge" />
            <Stat label="À venir" value={list.filter((j) => j.statut === "A_VENIR").length} />
          </dl>
        </div>
      )}

      <JalonDialog wsId={wsId} jalon={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        destructive
        title={`Supprimer « ${deleting?.nom ?? ""} » ?`}
        description="Le jalon disparaîtra de la frise, de la vue d'ensemble et de la synthèse enseignant."
        confirmLabel="Supprimer"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </section>
  );
}

export default JalonsPage;
