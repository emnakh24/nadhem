import { useState } from "react";
import { MoreHorizontal, Eye, User, UserMinus, Crown } from "lucide-react";
import type { Membre, Role } from "@/api/types";
import { useChangeRole, useRemoveMembre } from "@/hooks/useMembres";
import { formatDate } from "@/lib/dates";
import { RoleBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Props {
  wsId: number;
  membres: Membre[];
  ownerId: number | null;
  meId: number | null;
  canManage: boolean;
}

/** Équipe de l'espace. Seul le responsable peut changer un rôle ou retirer quelqu'un ; le propriétaire est intouchable (règle serveur). */
export function MembresList({ wsId, membres, ownerId, meId, canManage }: Props) {
  const changeRole = useChangeRole(wsId);
  const remove = useRemoveMembre(wsId);
  const [toRemove, setToRemove] = useState<Membre | null>(null);

  return (
    <>
      <ul className="grid gap-3 md:grid-cols-2">
        {membres.map((m) => {
          const isOwner = m.userId === ownerId;
          const isMe = m.userId === meId;
          const editable = canManage && !isOwner;
          const other: Exclude<Role, "RESPONSABLE"> = m.role === "ENSEIGNANT" ? "MEMBRE" : "ENSEIGNANT";
          return (
            <li key={m.id} className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
              <Avatar nom={m.nom} size="md" decorative />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                  <span className="truncate">{m.nom}</span>
                  {isMe && <Badge variant="accent" size="sm">Toi</Badge>}
                  {isOwner && (
                    <Badge variant="outline" size="sm">
                      <Crown aria-hidden /> Propriétaire
                    </Badge>
                  )}
                </p>
                <p className="truncate text-sm text-muted-foreground" title={m.email}>{m.email}</p>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <RoleBadge role={m.role} size="sm" /> Depuis le {formatDate(m.dateAjout)}
                </p>
              </div>
              {editable && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Actions pour ${m.nom}`}>
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{m.nom}</DropdownMenuLabel>
                    <DropdownMenuItem disabled={changeRole.isPending} onSelect={() => changeRole.mutate({ userId: m.userId, role: other })}>
                      {other === "ENSEIGNANT" ? <Eye aria-hidden className="h-4 w-4" /> : <User aria-hidden className="h-4 w-4" />}
                      Passer en {other === "ENSEIGNANT" ? "enseignant (lecture seule)" : "membre"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive onSelect={() => setToRemove(m)}>
                      <UserMinus aria-hidden className="h-4 w-4" /> Retirer de l'espace
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={toRemove !== null}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={`Retirer ${toRemove?.nom ?? ""} ?`}
        description="Cette personne perd l'accès à l'espace. Ses cartes et risques assignés seront mis à jour par le serveur."
        confirmLabel="Retirer"
        destructive
        pending={remove.isPending}
        onConfirm={() => toRemove && remove.mutate(toRemove.userId, { onSettled: () => setToRemove(null) })}
      />
    </>
  );
}
