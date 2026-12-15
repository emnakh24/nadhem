import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Eye, MoreHorizontal, Pencil, RotateCw, Rocket, Trash2 } from "lucide-react";
import { refreshWorkspace } from "@/hooks/invalidate";
import { useSante } from "@/hooks/usePlanning";
import { useFabricMood } from "@/hooks/useFabric";
import { useCharte } from "@/hooks/useCharte";
import { cadrageManque } from "@/lib/charte";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { cn } from "@/lib/cn";
import { PageTransition } from "@/components/layout/PageTransition";
import { workspacePath } from "@/components/layout/nav";
import { RoleBadge, SanteBadge } from "@/components/domain/badges";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { DeleteWorkspaceDialog, RenameWorkspaceDialog } from "@/components/workspace/WorkspaceDialogs";

function SanteChip({ wsId }: { wsId: number }) {
  const sante = useSante(wsId);
  if (sante.isLoading) return <Skeleton className="h-7 w-28 rounded-full" />;
  if (!sante.data) return null;
  return (
    <Link to={`/app/w/${wsId}`} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Santé du projet : ${sante.data.couleur}. Voir la vue d'ensemble`}>
      <SanteBadge couleur={sante.data.couleur} />
    </Link>
  );
}

/** Barre d'espace : nom, rôle, santé, actualisation, actions du responsable. */
export function WorkspaceLayout() {
  const wsId = useCurrentWorkspaceId();
  const nom = useWorkspaceStore((s) => s.nom) ?? "";
  const { role, readOnly, canManage } = usePermissions();
  const qc = useQueryClient();
  const fetching = useIsFetching({ queryKey: ["ws", wsId] }) > 0;
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  usePageTitle(nom);
  // Cadrage incomplet (objectif, date de début, méthode) : on le signale, sans bloquer
  const { pathname } = useLocation();
  const charte = useCharte(wsId);
  const manque = cadrageManque(charte.data);
  const surCadrage = /\/(demarrage|charte)\/?$/.test(pathname);
  const showCadrage = manque.length > 0 && !surCadrage && (canManage || manque.some((m) => m.key === "dateDebut"));
  // Le fond tissu suit la santé du projet (même requête que la pastille de santé : aucun appel en plus)
  useFabricMood(useSante(wsId).data?.couleur);

  return (
    <div className="mx-auto w-full max-w-[1480px] px-5 pb-16 sm:px-8 lg:px-10">
      <div className="sticky top-16 z-20 -mx-5 mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background/80 px-5 py-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:top-0 lg:-mx-10 lg:px-10">
        <p className="min-w-0 truncate font-display text-lg">{nom}</p>
        {role && <RoleBadge role={role} size="sm" />}
        <SanteChip wsId={wsId} />
        <div className="ml-auto flex items-center gap-1">
          <Tooltip label="Actualiser les données de l'espace">
            <Button variant="ghost" size="sm" onClick={() => void refreshWorkspace(qc, wsId)} aria-label="Actualiser">
              <RotateCw aria-hidden className={cn(fetching && "animate-spin")} />
              <span className="hidden sm:inline">{fetching ? "Actualisation…" : "Actualiser"}</span>
            </Button>
          </Tooltip>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Paramètres de l'espace">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setDialog("rename")}>
                  <Pencil aria-hidden /> Renommer l'espace
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => setDialog("delete")}>
                  <Trash2 aria-hidden /> Supprimer l'espace
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {showCadrage && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-sante-orange/25 bg-sante-orange-soft px-4 py-3 text-sm text-sante-orange">
          <Rocket aria-hidden className="h-4 w-4 shrink-0" />
          {canManage ? (
            <>
              <p className="min-w-0 flex-1 font-medium">
                Le cadrage du projet n'est pas terminé : il manque {manque.map((m) => m.label.toLowerCase()).join(", ")}. Le planning en a besoin.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to={workspacePath(wsId, "demarrage")}>Continuer le cadrage</Link>
              </Button>
            </>
          ) : (
            <p className="min-w-0 flex-1 font-medium">Le responsable n'a pas encore terminé le cadrage du projet (charte et date de début) : le planning n'est pas encore disponible.</p>
          )}
        </div>
      )}

      {readOnly && (
        <p role="note" className="mb-6 inline-flex items-center gap-2 rounded-full border bg-surface px-3.5 py-1.5 text-sm font-medium text-surface-foreground">
          <Eye aria-hidden className="h-4 w-4" /> Lecture seule — tu suis cet espace en tant qu'enseignant.
        </p>
      )}

      <PageTransition>
        <Outlet />
      </PageTransition>

      {canManage && (
        <>
          <RenameWorkspaceDialog open={dialog === "rename"} onOpenChange={(o) => setDialog(o ? "rename" : null)} workspace={{ id: wsId, nom }} />
          <DeleteWorkspaceDialog open={dialog === "delete"} onOpenChange={(o) => setDialog(o ? "delete" : null)} workspace={{ id: wsId, nom }} />
        </>
      )}
    </div>
  );
}

export default WorkspaceLayout;
