import { useState } from "react";
import { CheckCircle2, Clock, Hourglass, XCircle, X } from "lucide-react";
import type { Invitation, StatutInvitation } from "@/api/types";
import { useCancelInvitation } from "@/hooks/useMembres";
import { formatDate, formatRelative } from "@/lib/dates";
import { ROLE_LABEL } from "@/lib/guards";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const STATUT = {
  EN_ATTENTE: { label: "En attente", Icon: Clock, variant: "soft" },
  ACCEPTEE: { label: "Acceptée", Icon: CheckCircle2, variant: "vert" },
  REFUSEE: { label: "Refusée", Icon: XCircle, variant: "rouge" },
  EXPIREE: { label: "Expirée", Icon: Hourglass, variant: "neutral" },
} as const satisfies Record<StatutInvitation, { label: string; Icon: typeof Clock; variant: BadgeProps["variant"] }>;

/** Invitations envoyées (responsable). Seules celles en attente peuvent être annulées. */
export function InvitationsList({ wsId, invitations }: { wsId: number; invitations: Invitation[] }) {
  const cancel = useCancelInvitation(wsId);
  const [toCancel, setToCancel] = useState<Invitation | null>(null);

  return (
    <>
      <ul className="space-y-2">
        {invitations.map((i) => {
          const s = STATUT[i.statut];
          return (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-3 shadow-xs">
              <div className="min-w-0">
                <p className="truncate font-medium" title={i.email}>{i.email}</p>
                <p className="text-sm text-muted-foreground">
                  {ROLE_LABEL[i.role]} · {i.statut === "EN_ATTENTE" ? `expire ${formatRelative(i.dateExpiration)} (${formatDate(i.dateExpiration)})` : `échéance du ${formatDate(i.dateExpiration)}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={s.variant} size="sm">
                  <s.Icon aria-hidden /> {s.label}
                </Badge>
                {i.statut === "EN_ATTENTE" && (
                  <Button variant="ghost" size="icon-sm" aria-label={`Annuler l'invitation de ${i.email}`} onClick={() => setToCancel(i)}>
                    <X aria-hidden />
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={toCancel !== null}
        onOpenChange={(o) => !o && setToCancel(null)}
        title="Annuler cette invitation ?"
        description={`Le lien envoyé à ${toCancel?.email ?? ""} ne fonctionnera plus.`}
        confirmLabel="Annuler l'invitation"
        cancelLabel="Garder"
        destructive
        pending={cancel.isPending}
        onConfirm={() => toCancel && cancel.mutate(toCancel.id, { onSettled: () => setToCancel(null) })}
      />
    </>
  );
}
