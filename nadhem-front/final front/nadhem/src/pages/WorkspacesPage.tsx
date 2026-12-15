import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowUpRight, Mail, Plus } from "lucide-react";
import type { Role, Workspace } from "@/api/types";
import { useMe } from "@/hooks/useAuth";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { gsap, useGSAP } from "@/lib/gsap";
import { formatDate } from "@/lib/dates";
import { Logo } from "@/components/brand/Logo";
import { RoleBadge } from "@/components/domain/badges";
import { RevealText } from "@/components/fx/RevealText";
import { ErrorBlock } from "@/components/layout/QueryState";
import { PageTransition } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateWorkspaceDialog } from "@/components/workspace/WorkspaceDialogs";

type Filter = "TOUS" | Role;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "TOUS", label: "Tous" },
  { value: "RESPONSABLE", label: "Responsable" },
  { value: "MEMBRE", label: "Membre" },
  { value: "ENSEIGNANT", label: "Enseignant" },
];

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
}

function WorkspaceCard({ ws }: { ws: Workspace }) {
  return (
    <Link
      to={`/app/w/${ws.id}`}
      data-ws-card
      className="group relative flex h-full min-h-[200px] flex-col justify-between overflow-hidden rounded-xl border bg-card p-6 shadow-sm transition-[transform,box-shadow,border-color] duration-base ease-out hover:-translate-y-1 hover:border-brand-secondary/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {/* Monogramme décoratif */}
      <span aria-hidden className="pointer-events-none absolute -bottom-10 -right-2 select-none font-display text-[9rem] leading-none text-brand-secondary/10 transition-transform duration-slow ease-out group-hover:-translate-y-2 group-hover:scale-105">
        {ws.nom.trim().charAt(0).toUpperCase()}
      </span>
      <div className="relative space-y-3">
        <RoleBadge role={ws.role} size="sm" />
        <h2 className="text-display-sm">{ws.nom}</h2>
      </div>
      <div className="relative flex items-center justify-between text-sm text-muted-foreground">
        <span>Créé le {formatDate(ws.dateCreation)}</span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-secondary-foreground transition-[background-color,color,transform] duration-base group-hover:rotate-45 group-hover:bg-primary group-hover:text-primary-foreground">
          <ArrowUpRight aria-hidden className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

function WorkspaceGrid({ list }: { list: Workspace[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      if (!ref.current) return;
      gsap.from(ref.current.querySelectorAll("[data-ws-card]"), {
        opacity: 0,
        y: reduced ? 0 : 28,
        duration: reduced ? 0.2 : 0.7,
        stagger: reduced ? 0 : 0.06,
        clearProps: "opacity,transform",
      });
    },
    { scope: ref, dependencies: [list.length] },
  );
  return (
    <ul ref={ref} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((ws) => (
        <li key={ws.id}>
          <WorkspaceCard ws={ws} />
        </li>
      ))}
    </ul>
  );
}

function EmptyWorkspaces({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="fabric-fallback relative overflow-hidden rounded-xl border px-6 py-16 text-center">
      <div className="mx-auto max-w-md space-y-5">
        <Logo variant="check" decorative className="mx-auto h-14 w-14 text-primary" />
        <h2 className="text-display-sm">Ton premier projet commence ici</h2>
        <p className="text-muted-foreground">Crée un espace pour ton équipe, ou ouvre le lien d'invitation reçu par e-mail pour rejoindre un espace existant.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={onCreate}>
            <Plus aria-hidden /> Créer un espace
          </Button>
        </div>
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Mail aria-hidden className="h-4 w-4" /> Une invitation ? Ouvre simplement le lien reçu.
        </p>
      </div>
    </div>
  );
}

export function WorkspacesPage() {
  usePageTitle("Mes espaces");
  const me = useMe();
  const workspaces = useWorkspaces();
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<Filter>("TOUS");
  const prenom = me.data?.nom.split(" ")[0];

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { TOUS: 0, RESPONSABLE: 0, MEMBRE: 0, ENSEIGNANT: 0 };
    for (const ws of workspaces.data ?? []) {
      c.TOUS++;
      c[ws.role]++;
    }
    return c;
  }, [workspaces.data]);
  const visibleFilters = FILTERS.filter((f) => f.value === "TOUS" || counts[f.value] > 0);

  return (
    <PageTransition className="mx-auto w-full max-w-[1480px] space-y-10 px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{format(new Date(), "EEEE d MMMM", { locale: fr })}</p>
          {me.data ? (
            <RevealText as="h1" className="text-display-xl">
              {greeting()}, <span className="text-primary">{prenom}</span>.
            </RevealText>
          ) : (
            <Skeleton className="h-16 w-80" />
          )}
          <p className="text-[1.05rem] text-muted-foreground">
            {workspaces.data
              ? workspaces.data.length === 0
                ? "Aucun espace pour l'instant."
                : `${workspaces.data.length} espace${workspaces.data.length > 1 ? "s" : ""} de travail.`
              : " "}
          </p>
        </div>
        <Button size="lg" onClick={() => setCreating(true)}>
          <Plus aria-hidden /> Nouvel espace
        </Button>
      </header>

      {workspaces.isLoading ? (
        <div role="status" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <span className="sr-only">Chargement des espaces</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[200px] rounded-xl" />
          ))}
        </div>
      ) : workspaces.error ? (
        <ErrorBlock error={workspaces.error} onRetry={() => void workspaces.refetch()} />
      ) : !workspaces.data || workspaces.data.length === 0 ? (
        <EmptyWorkspaces onCreate={() => setCreating(true)} />
      ) : (
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          {visibleFilters.length > 2 && (
            <TabsList aria-label="Filtrer par rôle">
              {visibleFilters.map((f) => (
                <TabsTrigger key={f.value} value={f.value}>
                  {f.label}
                  <span className="tabular text-xs opacity-80">{counts[f.value]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          )}
          {visibleFilters.map((f) => (
            <TabsContent key={f.value} value={f.value}>
              <WorkspaceGrid list={f.value === "TOUS" ? workspaces.data : workspaces.data.filter((w) => w.role === f.value)} />
            </TabsContent>
          ))}
        </Tabs>
      )}

      <CreateWorkspaceDialog open={creating} onOpenChange={setCreating} />
    </PageTransition>
  );
}

export default WorkspacesPage;
