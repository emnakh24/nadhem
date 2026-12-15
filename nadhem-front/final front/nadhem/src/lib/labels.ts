import type { Methode, ReponsesMethode, StatutRisque } from "@/api/types";

export const METHODE_LABEL: Record<Methode, string> = {
  AGILE: "Agile",
  PLANIFIEE: "Planifiée",
  MODELE_EN_V: "Modèle en V",
  HYBRIDE: "Hybride",
};

export const METHODE_TAGLINE: Record<Methode, string> = {
  AGILE: "Itérations courtes, démonstrations fréquentes, priorités revues en continu.",
  PLANIFIEE: "Phases séquentielles, plan détaillé dès le départ, jalons de validation.",
  MODELE_EN_V: "Chaque étape de conception a sa phase de test et de validation en miroir.",
  HYBRIDE: "Cadre planifié pour les jalons, développement en itérations agiles.",
};

export const STATUT_RISQUE_OPTIONS: { value: StatutRisque; label: string }[] = [
  { value: "OUVERT", label: "Ouvert" },
  { value: "TRAITE", label: "Traité" },
  { value: "SURVENU", label: "Survenu" },
  { value: "CLOS", label: "Clos" },
];

export const ECHELLE_LABEL: Record<1 | 2 | 3, string> = { 1: "Faible", 2: "Moyenne", 3: "Forte" };

type Question<K extends keyof ReponsesMethode> = {
  key: K;
  question: string;
  aide: string;
  options: { value: ReponsesMethode[K]; label: string; description: string }[];
};

/** Questionnaire de recommandation de méthode (5 réponses obligatoires). */
export const QUESTIONS_METHODE: [
  Question<"besoins">,
  Question<"risque">,
  Question<"integrations">,
  Question<"disponibilite">,
  Question<"perimetre">,
] = [
  {
    key: "besoins",
    question: "Les besoins sont-ils connus d'avance ?",
    aide: "Pense à la probabilité que le client ou l'encadrant change d'avis en cours de route.",
    options: [
      { value: "STABLES", label: "Stables", description: "Le cahier des charges ne bougera presque pas." },
      { value: "PLUTOT_STABLES", label: "Plutôt stables", description: "Quelques ajustements sont probables." },
      { value: "EVOLUTIFS", label: "Évolutifs", description: "On découvrira les besoins en avançant." },
    ],
  },
  {
    key: "risque",
    question: "Quel est le niveau d'incertitude technique ?",
    aide: "Technologies nouvelles pour l'équipe, dépendances externes, inconnues…",
    options: [
      { value: "FAIBLE", label: "Faible", description: "Technologies maîtrisées, peu d'inconnues." },
      { value: "MOYEN", label: "Moyen", description: "Quelques points à explorer." },
      { value: "ELEVE", label: "Élevé", description: "Beaucoup d'inconnues, besoin de prototyper." },
    ],
  },
  {
    key: "integrations",
    question: "Le projet doit-il s'intégrer à d'autres systèmes ?",
    aide: "API tierces, matériel, systèmes existants de l'école ou d'une entreprise.",
    options: [
      { value: "PEU", label: "Peu ou pas", description: "Le projet est essentiellement autonome." },
      { value: "PLUSIEURS_COMPLEXES", label: "Plusieurs, complexes", description: "Interfaces multiples à valider rigoureusement." },
    ],
  },
  {
    key: "disponibilite",
    question: "Quand le client ou l'encadrant est-il disponible ?",
    aide: "Fréquence des retours possibles sur le travail produit.",
    options: [
      { value: "CONTINUE", label: "En continu", description: "Retours chaque semaine ou presque." },
      { value: "PONCTUELLE", label: "Ponctuellement", description: "Quelques points d'étape dans le semestre." },
      { value: "FIN_SEULEMENT", label: "À la fin seulement", description: "Une validation finale, peu d'échanges avant." },
    ],
  },
  {
    key: "perimetre",
    question: "Le périmètre peut-il être ajusté ?",
    aide: "Peut-on livrer moins de fonctionnalités si le temps manque ?",
    options: [
      { value: "FLEXIBLE", label: "Flexible", description: "On priorise et on coupe si nécessaire." },
      { value: "FIXE", label: "Fixe", description: "Tout ce qui est prévu doit être livré." },
    ],
  },
];
