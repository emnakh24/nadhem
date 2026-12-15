import { cn } from "@/lib/cn";

/** Teintes accordées à la palette, chacune vérifiée AA (texte foncé sur fond clair). */
const TONES = [
  "bg-plum-100 text-plum-800 dark:bg-plum-800 dark:text-plum-100",
  "bg-teal-100 text-teal-800 dark:bg-teal-800 dark:text-teal-100",
  "bg-plum-200 text-plum-900 dark:bg-plum-700 dark:text-plum-50",
  "bg-teal-200 text-teal-900 dark:bg-teal-700 dark:text-teal-50",
  "bg-sante-orange-soft text-sante-orange",
] as const;

export function initials(nom: string): string {
  const parts = nom.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : (parts[0]?.[1] ?? "");
  return (first + last).toUpperCase();
}

function toneFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length] ?? TONES[0];
}

const SIZES = { xs: "h-6 w-6 text-[0.6rem]", sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg" } as const;

export function Avatar({ nom, size = "sm", className, decorative = false }: { nom: string; size?: keyof typeof SIZES; className?: string; decorative?: boolean }) {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : nom}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : nom}
      className={cn("inline-grid shrink-0 select-none place-items-center rounded-full font-semibold tracking-wide ring-2 ring-card", SIZES[size], toneFor(nom), className)}
    >
      {initials(nom)}
    </span>
  );
}

export function AvatarStack({ noms, max = 4, size = "sm" }: { noms: string[]; max?: number; size?: keyof typeof SIZES }) {
  const shown = noms.slice(0, max);
  const rest = noms.length - shown.length;
  return (
    <span className="flex -space-x-2" aria-label={`${noms.length} membre${noms.length > 1 ? "s" : ""} : ${noms.join(", ")}`} role="img">
      {shown.map((n) => (
        <Avatar key={n} nom={n} size={size} decorative />
      ))}
      {rest > 0 && <span className={cn("inline-grid place-items-center rounded-full bg-muted font-semibold text-muted-foreground ring-2 ring-card", SIZES[size])}>+{rest}</span>}
    </span>
  );
}
