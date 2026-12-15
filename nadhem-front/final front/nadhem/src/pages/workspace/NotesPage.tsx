import { StickyNote } from "lucide-react";
import { useCurrentWorkspaceId, usePermissions, useWorkspaceStore } from "@/store/workspace";
import { useNotes } from "@/hooks/useNotes";
import { useMe } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { RevealGroup } from "@/components/fx/RevealGroup";
import { EmptyBlock, QueryState } from "@/components/layout/QueryState";
import { PageHeader } from "@/components/layout/PageHeader";
import { NoteCard } from "@/components/notes/NoteCard";
import { NoteComposer } from "@/components/notes/NoteComposer";
import { Badge } from "@/components/ui/badge";

export function NotesPage() {
  const wsId = useCurrentWorkspaceId();
  usePageTitle("Notes", useWorkspaceStore((s) => s.nom));
  const { canWrite, canManage } = usePermissions();
  const notes = useNotes(wsId);
  const me = useMe();
  const meId = me.data?.id ?? null;

  return (
    <RevealGroup as="section" className="space-y-8">
      <div data-reveal>
        <PageHeader
          eyebrow="Mémoire de l'équipe"
          title="Notes"
          description="Comptes rendus, idées, liens : un espace partagé que tout le monde peut lire."
          actions={notes.data && <Badge variant="soft"><StickyNote aria-hidden /> {notes.data.length} note{notes.data.length > 1 ? "s" : ""}</Badge>}
        />
      </div>

      {canWrite && (
        <div data-reveal className="max-w-3xl">
          <NoteComposer wsId={wsId} />
        </div>
      )}

      <div data-reveal>
        <QueryState
          query={notes}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyBlock title="Aucune note pour l'instant" description={canWrite ? "Écris la première : compte rendu de la dernière réunion, par exemple." : "L'équipe n'a pas encore partagé de note."} />}
        >
          {(list) => (
            <ul className="grid items-start gap-4 lg:grid-cols-2">
              {list.map((n) => (
                <NoteCard key={n.id} wsId={wsId} note={n} canEdit={canWrite && n.auteurId === meId} canDelete={canWrite && (n.auteurId === meId || canManage)} />
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </RevealGroup>
  );
}

export default NotesPage;
