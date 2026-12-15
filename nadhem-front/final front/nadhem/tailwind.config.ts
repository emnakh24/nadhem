import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/** Couleur liée à une variable CSS « R G B », compatible avec les modificateurs d'opacité (bg-primary/20). */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
const scale = (name: string) => Object.fromEntries(STEPS.map((s) => [s, v(`${name}-${s}`)]));

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", lg: "2rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      colors: {
        plum: scale("plum"),
        teal: scale("teal"),
        background: v("background"),
        foreground: v("foreground"),
        card: { DEFAULT: v("card"), foreground: v("card-foreground") },
        popover: { DEFAULT: v("popover"), foreground: v("popover-foreground") },
        surface: { DEFAULT: v("surface"), foreground: v("surface-foreground") },
        muted: { DEFAULT: v("muted"), foreground: v("muted-foreground") },
        border: v("border"),
        input: v("input"),
        ring: v("ring"),
        primary: { DEFAULT: v("primary"), foreground: v("primary-foreground"), hover: v("primary-hover") },
        secondary: { DEFAULT: v("secondary"), foreground: v("secondary-foreground") },
        "brand-secondary": v("brand-secondary"),
        accent: {
          DEFAULT: v("accent"),
          foreground: v("accent-foreground"),
          strong: v("accent-strong"),
          "strong-foreground": v("accent-strong-foreground"),
        },
        destructive: { DEFAULT: v("destructive"), foreground: v("destructive-foreground") },
        success: { DEFAULT: v("success"), foreground: v("success-foreground") },
        warning: { DEFAULT: v("warning"), foreground: v("warning-foreground") },
        sante: {
          vert: v("sante-vert"),
          "vert-soft": v("sante-vert-soft"),
          orange: v("sante-orange"),
          "orange-soft": v("sante-orange-soft"),
          rouge: v("sante-rouge"),
          "rouge-soft": v("sante-rouge-soft"),
          foreground: v("sante-foreground"),
        },
      },
      fontFamily: {
        display: ['"Clash Display"', '"Satoshi"', "system-ui", "sans-serif"],
        sans: ['"Satoshi"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
        arabic: ['"Noto Naskh Arabic"', '"Amiri"', "serif"],
      },
      fontSize: {
        // Échelle éditoriale : écarts francs entre texte et titres
        "display-2xl": ["clamp(3.5rem, 9vw, 8.5rem)", { lineHeight: "0.92", letterSpacing: "-0.035em" }],
        "display-xl": ["clamp(2.75rem, 6vw, 5.5rem)", { lineHeight: "0.95", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(2.25rem, 4vw, 3.75rem)", { lineHeight: "1", letterSpacing: "-0.025em" }],
        "display-md": ["clamp(1.75rem, 2.6vw, 2.5rem)", { lineHeight: "1.05", letterSpacing: "-0.02em" }],
        "display-sm": ["1.5rem", { lineHeight: "1.15", letterSpacing: "-0.015em" }],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius)",
        md: "var(--radius)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        DEFAULT: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        lift: "var(--shadow-lift)",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
        "in-out": "var(--ease-in-out)",
        spring: "var(--ease-spring)",
      },
      transitionDuration: {
        instant: "90ms",
        fast: "160ms",
        base: "260ms",
        slow: "480ms",
        slower: "900ms",
      },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
      },
      animation: {
        "fade-up": "fade-up var(--dur-base) var(--ease-out) both",
        shimmer: "shimmer 1.8s linear infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
