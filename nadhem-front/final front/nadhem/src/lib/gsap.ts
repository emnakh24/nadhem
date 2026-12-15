/**
 * Point d'entrée unique de GSAP : enregistre les plugins une seule fois et fixe les valeurs par défaut.
 * Toujours importer gsap depuis ce module.
 */
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DURATION, EASE } from "./motion";

gsap.registerPlugin(useGSAP, SplitText, Flip, ScrollTrigger);
gsap.defaults({ ease: EASE.out, duration: DURATION.slow });

export { gsap, useGSAP, SplitText, Flip, ScrollTrigger };
