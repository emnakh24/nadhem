import { NavLink } from "react-router-dom";
import { GraduationCap, LayoutGrid, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useEspacesEnseignant } from "@/hooks/useEnseignant";
import { useWorkspaceStore } from "@/store/workspace";
import { useUiStore } from "@/store/ui";
import { cn } from "@/lib/cn";
import { WORKSPACE_NAV, workspacePath, type NavItem } from "./nav";
import { UserMenu } from "./UserMenu";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

function SideLink({ item, href, collapsed, onNavigate }: { item: NavItem; href: string; collapsed: boolean; onNavigate?: () => void }) {
  const link = (
    <NavLink
      to={href}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-fast",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed && "justify-center px-0",
          isActive
            ? "bg-primary/10 font-semibold text-primary before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary dark:bg-primary/15"
            : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
        )
      }
    >
      <item.Icon aria-hidden className="h-[1.1rem] w-[1.1rem] shrink-0" />
      <span className={cn(collapsed && "sr-only")}>{item.label}</span>
    </NavLink>
  );
  return (
    <li>
      <Tooltip label={item.label} side="right" disabled={!collapsed}>
        {link}
      </Tooltip>
    </li>
  );
}

/** Contenu de la barre latérale (desktop et tiroir mobile). */
export function SidebarContent({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const wsId = useWorkspaceStore((s) => s.workspaceId);
  const espacesEns = useEspacesEnseignant();
  const isEnseignant = (espacesEns.data?.length ?? 0) > 0;
  const toggle = useUiStore((s) => s.toggleSidebar);

  const general: NavItem[] = [
    { to: "/app", label: "Mes espaces", Icon: LayoutGrid, end: true },
    ...(isEnseignant ? [{ to: "/app/enseignant", label: "Suivi enseignant", Icon: GraduationCap }] : []),
  ];

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className={cn("flex items-center justify-between gap-2", collapsed && "flex-col")}>
        <NavLink to="/app" onClick={onNavigate} aria-label="nadhem — mes espaces" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {collapsed ? <Logo variant="check" decorative className="h-9 w-9 text-primary" /> : <Logo variant="lockup" decorative className="h-9 text-primary" />}
        </NavLink>
        {!onNavigate && (
          <Tooltip label={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"} side="right">
            <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
          </Tooltip>
        )}
      </div>

      <nav aria-label="Navigation principale" className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
        <ul className="space-y-1">
          {general.map((item) => (
            <SideLink key={item.to} item={item} href={item.to} collapsed={collapsed} onNavigate={onNavigate} />
          ))}
        </ul>

        {wsId !== null && (
          <div className="space-y-3">
            <WorkspaceSwitcher collapsed={collapsed} />
            <ul className="space-y-1" aria-label="Sections de l'espace">
              {WORKSPACE_NAV.map((item) => (
                <SideLink key={item.label} item={item} href={workspacePath(wsId, item.to)} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </ul>
          </div>
        )}
      </nav>

      <UserMenu collapsed={collapsed} />
    </div>
  );
}
