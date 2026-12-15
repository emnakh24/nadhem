import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiStore } from "@/store/ui";
import { FabricBackground } from "@/components/fx/FabricBackground";
import { cn } from "@/lib/cn";
import { SidebarContent } from "./Sidebar";

/**
 * Coque de l'application connectée : barre latérale repliable (desktop),
 * barre supérieure + tiroir (mobile), zone de contenu.
 */
export function AppShell() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const mobileOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobile = useUiStore((s) => s.setMobileNav);
  const mood = useUiStore((s) => s.fabricMood);
  const { pathname } = useLocation();
  // Écrans de travail denses : tissu très discret et à faible coût
  const dense = /\/(kanban|planning)(\/|$)/.test(pathname);

  useEffect(() => setMobile(false), [pathname, setMobile]);

  return (
    <div className="relative isolate min-h-dvh bg-background">
      <FabricBackground variant={dense ? "faint" : "calm"} sante={mood} />
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r bg-card/70 backdrop-blur-xl transition-[width] duration-base ease-out lg:block",
          collapsed ? "w-[84px]" : "w-[272px]",
        )}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      <header className="surface-glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 lg:hidden">
        <Button variant="ghost" size="icon" aria-label="Ouvrir la navigation" aria-expanded={mobileOpen} onClick={() => setMobile(true)}>
          <Menu />
        </Button>
        <Logo variant="lockup" decorative className="h-8 text-primary" />
      </header>
      <Sheet open={mobileOpen} onOpenChange={setMobile}>
        <SheetContent side="left" className="p-0" hideClose>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Espaces, sections et compte</SheetDescription>
          <SidebarContent onNavigate={() => setMobile(false)} />
        </SheetContent>
      </Sheet>

      <div id="contenu" tabIndex={-1} className={cn("min-w-0 transition-[padding] duration-base ease-out focus:outline-none", collapsed ? "lg:pl-[84px]" : "lg:pl-[272px]")}>
        <Outlet />
      </div>
    </div>
  );
}
