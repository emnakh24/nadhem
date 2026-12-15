import { lazy, Suspense, useMemo, useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import type { Risque } from "@/api/types";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useDeleteRisque, useRisques } from "@/hooks/useRisques";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyBlock, ErrorBlock } from "@/components/layout/QueryState";
import { RiskList } from "@/components/risks/RiskList";
import { RiskMatrix } from "@/components/risks/RiskMatrix";
import { RisqueDialog } from "@/components/risks/RisqueDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Onglet bonus : le code 3D n'est téléchargé qu'à son ouverture
const RiskPhysicsView = lazy(() => import("@/components/risks/RiskPhysicsView"));

export function RisquesPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Risques", useWorkspaceStore((s) => s.nom));
  const { canWrite } = usePermissions();
  const risques = useRisques(wsId);
  const remove = useDeleteRisque(wsId);
  const [showInactive, setShowInactive] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Risque | null>(null);
  const [deleting, setDeleting] = useState<Risque | null>(null);

  const all = risques.data ?? [];
  const visible = useMemo(() => (showInactive ? all : all.filter((r) => r.statut === "OUVERT" || r.statut === "SURVENU")), [all, showInactive]);
  const fortsOuverts = all.filter((r) => r.fortOuvert).length;

  const open = (r: Risque | null) => {
    setEditing(r);
    setDialogOpen(true);
  };

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Anticiper"
        title="Risques"
        description="Probabilité × impact : le niveau et l'indicateur « fort ouvert » sont calculés par le serveur."
        actions={
          <>
            {fortsOuverts > 0 && (
              <Badge variant="rouge">
                <ShieldAlert aria-hidden /> {fortsOuverts} risque{fortsOuverts > 1 ? "s" : ""} fort{fortsOuverts > 1 ? "s" : ""} ouvert{fortsOuverts > 1 ? "s" : ""}
              </Badge>
            )}
            {canWrite && (
              <Button onClick={() => open(null)}>
                <Plus aria-hidden /> Nouveau risque
              </Button>
            )}
          </>
        }
      />

      {risques.isLoading ? (
        <Skeleton className="h-[520px] rounded-xl" />
      ) : risques.error ? (
        <ErrorBlock error={risques.error} onRetry={() => void risques.refetch()} />
      ) : all.length === 0 ? (
        <EmptyBlock
          title="Aucun risque identifié"
          description="Un risque bien décrit, c'est une cause, un événement redouté et un effet — puis un plan pour l'éviter et un plan B."
          action={
            canWrite && (
              <Button onClick={() => open(null)}>
                <Plus aria-hidden /> Identifier un risque
              </Button>
            )
          }
        />
      ) : (
        <Tabs defaultValue="matrice">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TabsList aria-label="Affichage des risques">
              <TabsTrigger value="matrice">Matrice 3 × 3</TabsTrigger>
              <TabsTrigger value="liste">Liste</TabsTrigger>
              <TabsTrigger value="physique">Vue physique</TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-2.5">
              <Switch id="show-inactive" checked={showInactive} onCheckedChange={setShowInactive} />
              <Label htmlFor="show-inactive">Afficher les risques traités et clos</Label>
            </div>
          </div>
          <TabsContent value="matrice">
            <RiskMatrix risques={visible} onSelect={canWrite ? open : undefined} />
            {!canWrite && <p className="mt-3 text-sm text-muted-foreground">Consulte l'onglet « Liste » pour le détail des plans de prévention et de secours.</p>}
          </TabsContent>
          <TabsContent value="liste">
            <RiskList risques={visible} canWrite={canWrite} onEdit={open} onDelete={setDeleting} />
          </TabsContent>
          <TabsContent value="physique">
            <Suspense fallback={<Skeleton className="aspect-[3/2] w-full max-w-[52rem] rounded-xl" />}>
              <RiskPhysicsView risques={visible} onEdit={canWrite ? open : undefined} />
            </Suspense>
          </TabsContent>
        </Tabs>
      )}

      <RisqueDialog wsId={wsId} risque={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        destructive
        title="Supprimer ce risque ?"
        description={deleting ? `« ${deleting.evenement} » sera retiré de la matrice et de l'indicateur de santé.` : undefined}
        confirmLabel="Supprimer"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </section>
  );
}

export default RisquesPage;
