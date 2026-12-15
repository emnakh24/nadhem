import { Link } from "react-router-dom";
import { ArrowLeft, CalendarRange, Compass, Rocket, Target, Users } from "lucide-react";
import type { Charte } from "@/api/types";
import { cadrageManque } from "@/lib/charte";
import { formatDate } from "@/lib/dates";
import { METHODE_LABEL } from "@/lib/labels";
import { workspacePath } from "@/components/layout/nav";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function Row({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <span aria-hidden className="mt-0.5 text-primary">{icon}</span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-sm font-semibold text-muted-foreground">{title}</p>
        {children}
      </div>
    </li>
  );
}

/** Dernière étape : récapitulatif, ce qui manque encore (bloquant) et ce qui peut être amélioré plus tard (SMART). */
export function OnboardingSummary({
  wsId,
  charte,
  onBack,
  onStart,
}: {
  wsId: number;
  charte: Charte;
  onBack: (step: "cadrage" | "methode") => void;
  onStart: () => void;
}) {
  const manque = cadrageManque(charte);
  const smart = charte.verificationSmart;
  const aAmeliorer = smart.criteres.filter((c) => c.points < 1 && c.conseil);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-display-md">Tout est prêt ?</h2>
        <p className="text-muted-foreground">Voici le cadre de ton projet. Tu pourras tout modifier plus tard depuis la page Charte.</p>
      </div>

      {manque.length > 0 && (
        <Alert tone="error" title="Il manque encore de quoi démarrer">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {manque.map((m) => (
              <li key={m.key}>
                {m.label}{" "}
                <button type="button" className="font-medium underline underline-offset-4" onClick={() => onBack(m.key === "methode" ? "methode" : "cadrage")}>
                  {m.key === "methode" ? "Choisir la méthode" : "Compléter"}
                </button>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <ul className="space-y-3">
        <Row icon={<Target className="h-5 w-5" />} title="Objectif">
          <p className="whitespace-pre-line">{charte.objectif || <span className="text-muted-foreground">Non renseigné</span>}</p>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant={smart.conforme ? "vert" : "orange"} size="sm">
              SMART {smart.score}/5
            </Badge>
            <span className="text-muted-foreground">{smart.conforme ? "Objectif conforme SMART." : "Pas encore conforme : c'est une aide, pas un blocage."}</span>
          </p>
          {!smart.conforme && aAmeliorer.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
              {aAmeliorer.map((c) => (
                <li key={c.critere}>
                  <span className="font-medium text-foreground">{c.critere} :</span> {c.conseil}
                </li>
              ))}
            </ul>
          )}
        </Row>
        <Row icon={<CalendarRange className="h-5 w-5" />} title="Calendrier">
          <p className="tabular">
            {charte.dateDebut ? formatDate(charte.dateDebut) : <span className="text-destructive">Date de début manquante</span>}
            {" → "}
            {charte.echeance ? formatDate(charte.echeance) : <span className="text-muted-foreground">échéance non définie</span>}
          </p>
        </Row>
        <Row icon={<Compass className="h-5 w-5" />} title="Méthode recommandée">
          {charte.methodeRecommandee ? (
            <>
              <p className="font-medium">{METHODE_LABEL[charte.methodeRecommandee]}</p>
              {charte.justificationMethode && <p className="text-sm text-muted-foreground">{charte.justificationMethode}</p>}
            </>
          ) : (
            <p className="text-destructive">Pas encore choisie</p>
          )}
        </Row>
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={onStart} disabled={manque.length > 0}>
          <Rocket aria-hidden /> Commencer le travail
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to={workspacePath(wsId, "membres")}>
            <Users aria-hidden /> Inviter mon équipe
          </Link>
        </Button>
        <Button variant="ghost" onClick={() => onBack("methode")}>
          <ArrowLeft aria-hidden /> Retour
        </Button>
      </div>
    </div>
  );
}
