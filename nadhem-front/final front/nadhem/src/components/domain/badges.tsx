import { AlertOctagon, ArrowDown, ArrowRight, ArrowUp, CheckCircle2, CircleDot, Clock, Crown, Eye, ShieldAlert, ShieldCheck, User } from "lucide-react";
import type { CouleurSante, NiveauRisque, Priorite, Role, StatutJalon, StatutRisque } from "@/api/types";
import { Badge, type BadgeProps } from "@/components/ui/badge";

/**
 * Badges métier : la couleur n'est jamais le seul porteur de sens (icône + libellé systématiques).
 */

const ROLE = {
  RESPONSABLE: { label: "Responsable", Icon: Crown, variant: "primary" },
  MEMBRE: { label: "Membre", Icon: User, variant: "soft" },
  ENSEIGNANT: { label: "Enseignant", Icon: Eye, variant: "outline" },
} as const satisfies Record<Role, { label: string; Icon: typeof Crown; variant: BadgeProps["variant"] }>;

export function RoleBadge({ role, size }: { role: Role; size?: BadgeProps["size"] }) {
  const { label, Icon, variant } = ROLE[role];
  return (
    <Badge variant={variant} size={size}>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}

export const SANTE_META = {
  VERT: { label: "Projet sain", short: "Vert", Icon: ShieldCheck, soft: "vert", solid: "vert-solid" },
  ORANGE: { label: "À surveiller", short: "Orange", Icon: ShieldAlert, soft: "orange", solid: "orange-solid" },
  ROUGE: { label: "En danger", short: "Rouge", Icon: AlertOctagon, soft: "rouge", solid: "rouge-solid" },
} as const satisfies Record<CouleurSante, { label: string; short: string; Icon: typeof ShieldCheck; soft: BadgeProps["variant"]; solid: BadgeProps["variant"] }>;

export function SanteBadge({ couleur, solid = false, size }: { couleur: CouleurSante; solid?: boolean; size?: BadgeProps["size"] }) {
  const m = SANTE_META[couleur];
  return (
    <Badge variant={solid ? m.solid : m.soft} size={size}>
      <m.Icon aria-hidden /> {m.label}
    </Badge>
  );
}

const PRIORITE = {
  HAUTE: { label: "Haute", Icon: ArrowUp, variant: "rouge" },
  MOYENNE: { label: "Moyenne", Icon: ArrowRight, variant: "orange" },
  BASSE: { label: "Basse", Icon: ArrowDown, variant: "neutral" },
} as const satisfies Record<Priorite, { label: string; Icon: typeof ArrowUp; variant: BadgeProps["variant"] }>;

export function PrioriteBadge({ priorite, size = "sm" }: { priorite: Priorite; size?: BadgeProps["size"] }) {
  const { label, Icon, variant } = PRIORITE[priorite];
  return (
    <Badge variant={variant} size={size}>
      <Icon aria-hidden /> <span className="sr-only">Priorité </span>
      {label}
    </Badge>
  );
}

const NIVEAU = {
  FAIBLE: { label: "Faible", variant: "vert" },
  MOYENNE: { label: "Moyenne", variant: "orange" },
  FORTE: { label: "Forte", variant: "rouge" },
} as const satisfies Record<NiveauRisque, { label: string; variant: BadgeProps["variant"] }>;

export function NiveauBadge({ niveau, size }: { niveau: NiveauRisque; size?: BadgeProps["size"] }) {
  const { label, variant } = NIVEAU[niveau];
  return (
    <Badge variant={variant} size={size}>
      <span aria-hidden className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-2 w-1 rounded-full ${i <= ["FAIBLE", "MOYENNE", "FORTE"].indexOf(niveau) ? "bg-current" : "bg-current opacity-30"}`} />
        ))}
      </span>
      <span className="sr-only">Niveau </span>
      {label}
    </Badge>
  );
}

const STATUT_RISQUE = {
  OUVERT: { label: "Ouvert", variant: "soft" },
  TRAITE: { label: "Traité", variant: "vert" },
  SURVENU: { label: "Survenu", variant: "rouge" },
  CLOS: { label: "Clos", variant: "neutral" },
} as const satisfies Record<StatutRisque, { label: string; variant: BadgeProps["variant"] }>;

export function StatutRisqueBadge({ statut, size = "sm" }: { statut: StatutRisque; size?: BadgeProps["size"] }) {
  const { label, variant } = STATUT_RISQUE[statut];
  return (
    <Badge variant={variant} size={size}>
      <CircleDot aria-hidden /> {label}
    </Badge>
  );
}

const STATUT_JALON = {
  A_VENIR: { label: "À venir", Icon: Clock, variant: "soft" },
  ATTEINT: { label: "Atteint", Icon: CheckCircle2, variant: "vert" },
  EN_RETARD: { label: "En retard", Icon: AlertOctagon, variant: "rouge" },
} as const satisfies Record<StatutJalon, { label: string; Icon: typeof Clock; variant: BadgeProps["variant"] }>;

export function StatutJalonBadge({ statut, size = "sm" }: { statut: StatutJalon; size?: BadgeProps["size"] }) {
  const { label, Icon, variant } = STATUT_JALON[statut];
  return (
    <Badge variant={variant} size={size}>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}
