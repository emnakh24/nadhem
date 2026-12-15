import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "info" | "success" | "warning" | "error";

const TONES: Record<Tone, { cls: string; Icon: typeof Info }> = {
  info: { cls: "border-plum-200 bg-surface text-surface-foreground dark:border-plum-800", Icon: Info },
  success: { cls: "border-sante-vert/25 bg-sante-vert-soft text-sante-vert", Icon: CheckCircle2 },
  warning: { cls: "border-sante-orange/25 bg-sante-orange-soft text-sante-orange", Icon: AlertTriangle },
  error: { cls: "border-sante-rouge/25 bg-sante-rouge-soft text-sante-rouge", Icon: XCircle },
};

/** Message contextuel ; `error` est annoncé immédiatement aux lecteurs d'écran. */
export function Alert({ tone = "info", title, children, className }: { tone?: Tone; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { cls, Icon } = TONES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-lg border px-4 py-3 text-sm", cls, className)}>
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="font-medium [&_a]:underline">{children}</div>}
      </div>
    </div>
  );
}
