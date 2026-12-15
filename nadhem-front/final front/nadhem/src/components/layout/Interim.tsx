import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "./PageHeader";

/**
 * Écrans provisoires des sections pas encore livrées : fonctionnels (données réelles),
 * remplacés phase par phase par les écrans définitifs.
 */
export function InterimPage({ title, phase, children }: { title: string; phase: number; children: ReactNode }) {
  return (
    <section className="space-y-8">
      <PageHeader title={title} actions={<Badge variant="soft">Écran complet en Phase {phase}</Badge>} />
      {children}
    </section>
  );
}

export function Row({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-lg border bg-card px-4 py-3 shadow-xs">
      <div className="min-w-0 flex-1">{children}</div>
      {aside && <div className="shrink-0 text-sm text-muted-foreground">{aside}</div>}
    </li>
  );
}
