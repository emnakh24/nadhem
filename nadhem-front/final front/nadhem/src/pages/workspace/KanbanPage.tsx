import { LayoutTemplate } from "lucide-react";
import { useCurrentWorkspaceId, usePermissions } from "@/store/workspace";
import { useBoard, useCreateColonnesGabarit } from "@/hooks/useKanban";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useWorkspaceStore } from "@/store/workspace";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorBlock } from "@/components/layout/QueryState";
import { CardDetailSheet } from "@/components/kanban/CardDetailSheet";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { useCardParam } from "@/components/kanban/useCardParam";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function BoardSkeleton() {
  return (
    <div role="status" className="flex gap-4 overflow-hidden">
      <span className="sr-only">Chargement du tableau</span>
      {[5, 3, 4, 2].map((n, i) => (
        <div key={i} className="w-[300px] shrink-0 space-y-2.5 rounded-xl border bg-surface/60 p-3">
          <Skeleton className="h-6 w-28" />
          {Array.from({ length: n }, (_, j) => (
            <Skeleton key={j} className="h-24 rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function KanbanPage() {
  const wsId = useCurrentWorkspaceId();
  const nom = useWorkspaceStore((s) => s.nom);
  usePageTitle("Kanban", nom);
  const { canWrite } = usePermissions();
  const board = useBoard(wsId);
  const gabarit = useCreateColonnesGabarit(wsId);
  const [openId, openCard, closeCard] = useCardParam();

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Tableau"
        title="Kanban"
        description={canWrite ? "Glisse les cartes d'une colonne à l'autre, ou utilise le clavier : Espace pour saisir, flèches, Espace pour déposer." : undefined}
      />

      {board.isLoading ? (
        <BoardSkeleton />
      ) : board.error ? (
        <ErrorBlock error={board.error} onRetry={board.refetch} />
      ) : board.colonnes.length === 0 ? (
        <div className="fabric-fallback rounded-xl border px-6 py-16 text-center">
          <div className="mx-auto max-w-md space-y-5">
            <Logo variant="check" decorative className="mx-auto h-14 w-14 text-primary" />
            <h2 className="text-display-sm">Ce tableau est encore vide</h2>
            <p className="text-muted-foreground">
              {canWrite ? "Commence avec le gabarit classique — À faire, En cours, Terminé — puis adapte-le à ton équipe." : "L'équipe n'a pas encore créé de colonnes."}
            </p>
            {canWrite && (
              <Button size="lg" loading={gabarit.isPending} onClick={() => gabarit.mutate()}>
                <LayoutTemplate aria-hidden /> Créer le gabarit
              </Button>
            )}
          </div>
        </div>
      ) : (
        <KanbanBoard wsId={wsId} board={board} canWrite={canWrite} onOpenCard={openCard} />
      )}

      <CardDetailSheet wsId={wsId} cardId={openId} board={board} canWrite={canWrite} onClose={closeCard} />
    </section>
  );
}

export default KanbanPage;
