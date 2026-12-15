import { useNavigate } from "react-router-dom";
import { Check, ChevronsUpDown, LayoutGrid } from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useWorkspaceStore } from "@/store/workspace";
import { ROLE_LABEL } from "@/lib/guards";
import { cn } from "@/lib/cn";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { workspacePath } from "./nav";

/** Bascule rapide entre espaces, en conservant la section courante si possible. */
export function WorkspaceSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const navigate = useNavigate();
  const currentId = useWorkspaceStore((s) => s.workspaceId);
  const nom = useWorkspaceStore((s) => s.nom);
  const role = useWorkspaceStore((s) => s.role);
  const workspaces = useWorkspaces();

  const go = (id: number) => {
    const section = window.location.pathname.split("/")[4] ?? "";
    navigate(workspacePath(id, section));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Espace courant : ${nom ?? ""}. Changer d'espace`}
        className={cn(
          "group flex w-full items-center gap-3 rounded-lg border bg-card p-2 text-left shadow-xs transition-colors hover:border-brand-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed && "justify-center border-transparent bg-transparent shadow-none",
        )}
      >
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary font-display text-base text-primary-foreground">
          {(nom ?? "?").trim().charAt(0).toUpperCase()}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{nom}</span>
              {role && <span className="block text-xs text-muted-foreground">{ROLE_LABEL[role]}</span>}
            </span>
            <ChevronsUpDown aria-hidden className="h-4 w-4 text-muted-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>Mes espaces</DropdownMenuLabel>
        {workspaces.data?.map((ws) => (
          <DropdownMenuItem key={ws.id} onSelect={() => go(ws.id)}>
            <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-secondary text-xs font-semibold text-secondary-foreground">
              {ws.nom.trim().charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 truncate">{ws.nom}</span>
            <span className="text-xs text-muted-foreground">{ROLE_LABEL[ws.role]}</span>
            {ws.id === currentId && <Check aria-label="Espace courant" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/app")}>
          <LayoutGrid aria-hidden /> Tous mes espaces
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
