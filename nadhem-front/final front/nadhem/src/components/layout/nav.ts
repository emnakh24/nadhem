import { CalendarRange, FileText, FlaskConical, Flag, KanbanSquare, LayoutDashboard, ShieldAlert, StickyNote, Users, type LucideIcon ,Target,ClipboardList,Sparkles} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
}

/** Sections d'un espace (chemins relatifs à /app/w/:id). */
export const WORKSPACE_NAV: NavItem[] = [
  { to: "", label: "Vue d'ensemble", Icon: LayoutDashboard, end: true },
  { to: "kanban", label: "Kanban", Icon: KanbanSquare },
  { to: "planning", label: "Planning", Icon: CalendarRange },
  { to: "jalons", label: "Jalons", Icon: Flag },
  { to: "risques", label: "Risques", Icon: ShieldAlert },
  { to: "charte", label: "Charte", Icon: FileText },
  { to: "simulateur", label: "Simulateur", Icon: FlaskConical },
  { to: "decision-lab", label: "Decision Lab", Icon: Target },
  { to: "rapport", label: "Rapport", Icon: ClipboardList },
  { to: "copilot", label: "Copilot", Icon: Sparkles },
  { to: "notes", label: "Notes", Icon: StickyNote },
  { to: "membres", label: "Membres", Icon: Users },
];

export const workspacePath = (id: number, to = "") => (to ? `/app/w/${id}/${to}` : `/app/w/${id}`);
