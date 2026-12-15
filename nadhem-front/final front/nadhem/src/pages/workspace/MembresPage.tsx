import { useState } from "react";
import { Eye, Crown, Lock, User, UserPlus } from "lucide-react";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useInvitations, useMembres } from "@/hooks/useMembres";
import { useMe } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { usePageTitle } from "@/hooks/usePageTitle";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { InvitationsList } from "@/components/members/InvitationsList";
import { InviteDialog } from "@/components/members/InviteDialog";
import { MembresList } from "@/components/members/MembresList";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ROLES = [
  { Icon: Crown, nom: "Responsable", texte: "Propriétaire de l'espace : tout modifier, gérer l'équipe et les invitations." },
  { Icon: User, nom: "Membre", texte: "Crée et modifie cartes, planning, jalons, risques, charte et notes." },
  { Icon: Eye, nom: "Enseignant", texte: "Suit le projet en lecture seule, avec une synthèse dédiée." },
] as const;

export function MembresPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Membres", useWorkspaceStore((s) => s.nom));
  const { canManage } = usePermissions();
  const membres = useMembres(wsId);
  const invitations = useInvitations(wsId, canManage);
  const workspace = useWorkspace(wsId);
  const me = useMe();
  const [inviting, setInviting] = useState(false);

  return (
    <RevealGroup as="section" className="space-y-10">
      <div data-reveal>
        <PageHeader
          eyebrow="Équipe"
          title="Membres"
          description="Qui travaille sur le projet, avec quels droits."
          actions={
            canManage ? (
              <Button onClick={() => setInviting(true)}>
                <UserPlus aria-hidden /> Inviter
              </Button>
            ) : (
              <Badge variant="outline">
                <Lock aria-hidden /> Gestion réservée au responsable
              </Badge>
            )
          }
        />
      </div>

      <section data-reveal aria-labelledby="membres-titre" className="space-y-3">
        <h2 id="membres-titre" className="font-display text-lg">
          Équipe {membres.data && <span className="tabular text-muted-foreground">({membres.data.length})</span>}
        </h2>
        <QueryState query={membres} isEmpty={(d) => d.length === 0} empty={<EmptyBlock title="Aucun membre" />}>
          {(list) => <MembresList wsId={wsId} membres={list} ownerId={workspace.data?.proprietaireId ?? null} meId={me.data?.id ?? null} canManage={canManage} />}
        </QueryState>
      </section>

      {canManage && (
        <section data-reveal aria-labelledby="invitations-titre" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="invitations-titre" className="font-display text-lg">Invitations</h2>
          </div>
          <QueryState
            query={invitations}
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyBlock
                title="Aucune invitation envoyée"
                description="Invite des camarades ou un enseignant par e-mail."
                action={
                  <Button variant="outline" size="sm" onClick={() => setInviting(true)}>
                    <UserPlus aria-hidden /> Inviter quelqu'un
                  </Button>
                }
              />
            }
          >
            {(list) => <InvitationsList wsId={wsId} invitations={list} />}
          </QueryState>
        </section>
      )}

      <section data-reveal aria-labelledby="roles-titre" className="space-y-3">
        <h2 id="roles-titre" className="font-display text-lg">Que peut chaque rôle ?</h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {ROLES.map(({ Icon, nom, texte }) => (
            <li key={nom} className="space-y-1.5 rounded-xl border bg-surface p-4">
              <p className="flex items-center gap-2 font-semibold"><Icon aria-hidden className="h-4 w-4 text-primary" /> {nom}</p>
              <p className="text-sm text-muted-foreground">{texte}</p>
            </li>
          ))}
        </ul>
        {!canManage && <Alert tone="info">Seul le responsable de l'espace peut inviter, changer un rôle ou retirer un membre.</Alert>}
      </section>

      {canManage && <InviteDialog wsId={wsId} open={inviting} onOpenChange={setInviting} />}
    </RevealGroup>
  );
}

export default MembresPage;
