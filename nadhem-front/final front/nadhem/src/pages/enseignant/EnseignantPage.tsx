import { Link } from "react-router-dom";
import { ArrowUpRight, GraduationCap } from "lucide-react";
import { useEspacesEnseignant } from "@/hooks/useEnseignant";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDate } from "@/lib/dates";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";

export function EnseignantPage() {
  usePageTitle("Suivi enseignant");
  const espaces = useEspacesEnseignant();
  return (
    <main className="mx-auto w-full max-w-[1480px] px-5 py-10 sm:px-8 lg:px-10">
      <RevealGroup as="section" className="space-y-8">
        <div data-reveal>
          <PageHeader
            eyebrow="Vue enseignant"
            title="Espaces suivis"
            description="Une synthèse en lecture seule de chaque projet que tu encadres : charte, jalons, risques et avancement."
            actions={espaces.data && <Badge variant="soft"><GraduationCap aria-hidden /> {espaces.data.length} espace{espaces.data.length > 1 ? "s" : ""}</Badge>}
          />
        </div>
        <div data-reveal>
          <QueryState
            query={espaces}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyBlock title="Aucun espace suivi" description="Les espaces où tu es invité·e comme enseignant apparaîtront ici." />}
          >
            {(list) => (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((ws) => (
                  <li key={ws.id}>
                    <Link
                      to={`/app/enseignant/${ws.id}`}
                      className="group flex h-full flex-col justify-between gap-6 rounded-xl border bg-card p-5 shadow-xs transition-[box-shadow,transform,border-color] duration-base ease-out hover:-translate-y-0.5 hover:border-brand-secondary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <div className="space-y-1">
                        <p className="font-display text-display-sm">{ws.nom}</p>
                        <p className="text-sm text-muted-foreground">Créé le {formatDate(ws.dateCreation)}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                        Ouvrir la synthèse <ArrowUpRight aria-hidden className="h-4 w-4 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </div>
      </RevealGroup>
    </main>
  );
}

export default EnseignantPage;
