import { forwardRef, useId, type SVGProps } from "react";
import { cn } from "@/lib/cn";
import { BOX_PATH, CALLI_PATH, CHECK_VIEWBOX, MARK_VIEWBOX, TICK_PATH } from "./logo-paths";

type LogoVariant =
  /** Logo complet vertical : case cochée + calligraphie نظّم (logo officiel) */
  | "mark"
  /** Case cochée seule : petites tailles (favicon, onglets, avatars) */
  | "check"
  /** Version horizontale : marque + mot « nadhem » en Clash Display */
  | "lockup";

export interface LogoProps extends Omit<SVGProps<SVGSVGElement>, "ref"> {
  variant?: LogoVariant;
  /** Texte accessible. Mettre `decorative` si le logo est accompagné de son nom en clair. */
  title?: string;
  decorative?: boolean;
}

const STROKE = { fill: "none", strokeWidth: 17, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/**
 * Logo nadhem en SVG inline : hérite de `currentColor` (text-primary en clair, text-plum-100 en sombre).
 * Les tracés sont exposés via data-attributes pour l'animation d'apparition GSAP (Phase 2).
 */
export const Logo = forwardRef<SVGSVGElement, LogoProps>(function Logo(
  { variant = "mark", title = "nadhem — نظّم", decorative = false, className, ...rest },
  ref,
) {
  const titleId = useId();
  const a11y = decorative
    ? { "aria-hidden": true as const, focusable: "false" as const }
    : { role: "img" as const, "aria-labelledby": titleId };

  if (variant === "check") {
    return (
      <svg ref={ref} viewBox={CHECK_VIEWBOX} className={cn("h-8 w-8", className)} {...a11y} {...rest}>
        {!decorative && <title id={titleId}>{title}</title>}
        <g stroke="currentColor" {...STROKE}>
          <path data-logo="box" d={BOX_PATH} />
          <path data-logo="tick" d={TICK_PATH} />
        </g>
      </svg>
    );
  }

  const mark = (
    <>
      <g stroke="currentColor" {...STROKE}>
        <path data-logo="box" d={BOX_PATH} />
        <path data-logo="tick" d={TICK_PATH} />
      </g>
      <path data-logo="calligraphy" fill="currentColor" fillRule="evenodd" d={CALLI_PATH} />
    </>
  );

  if (variant === "lockup") {
    // Marque (cadrée sur 813×813) à gauche + mot latin à droite, sur une même ligne de base visuelle
    const [x, y, s] = MARK_VIEWBOX.split(" ").map(Number) as [number, number, number, number];
    return (
      <svg ref={ref} viewBox={`${x} ${y} ${s * 2.6} ${s}`} className={cn("h-10 w-auto", className)} {...a11y} {...rest}>
        {!decorative && <title id={titleId}>{title}</title>}
        {mark}
        <text
          data-logo="wordmark"
          x={x + s * 0.84}
          y={y + s * 0.64}
          fill="currentColor"
          fontFamily='"Clash Display", "Satoshi", system-ui, sans-serif'
          fontWeight={600}
          fontSize={s * 0.42}
          letterSpacing={-s * 0.012}
        >
          nadhem
        </text>
      </svg>
    );
  }

  return (
    <svg ref={ref} viewBox={MARK_VIEWBOX} className={cn("h-16 w-16", className)} {...a11y} {...rest}>
      {!decorative && <title id={titleId}>{title}</title>}
      {mark}
    </svg>
  );
});
