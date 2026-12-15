package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

/**
 * Decision Lab : prévision de la date de fin par simulation Monte Carlo.
 *
 * Principe : chaque tâche a trois durées (optimiste, probable, pessimiste). On refait le planning
 * nbSimulations fois en tirant au hasard la durée de chaque tâche (loi triangulaire), puis on
 * regarde comment les dates de fin se répartissent.
 *
 * Le calcul d'un planning est délégué à PlanningCalculator (mêmes règles que le Gantt).
 * Classe sans accès à la base : testable avec JUnit sans Spring.
 *
 * Astuce de comparaison : avec la même graine (seed), deux scénarios utilisent les MÊMES tirages
 * aléatoires. La différence observée vient donc uniquement de la décision testée, pas du hasard.
 */
@Service
public class MonteCarloCalculator {

    // optimiste <= probable <= pessimiste (garanti par le service qui construit les tâches).
    public record TacheIncertaine(Long id, String titre, int optimiste, int probable, int pessimiste,
                                  Set<Long> predecesseurs) {
    }

    public record Barre(LocalDate date, int nombre) {
    }

    public record TacheSensible(Long id, String titre, int optimiste, int probable, int pessimiste,
                                double criticitePourcent) {
    }

    // probabiliteAvantEcheance : null si aucune échéance n'est définie dans la charte.
    public record Resultat(int nbSimulations, LocalDate finMin, LocalDate finMax,
                           LocalDate fin50, LocalDate fin80, LocalDate fin90,
                           Double probabiliteAvantEcheance,
                           List<Barre> distribution, List<TacheSensible> tachesSensibles) {
    }

    private final PlanningCalculator planning;

    public MonteCarloCalculator(PlanningCalculator planning) {
        this.planning = planning;
    }

    //---------------------------------------------
    public Resultat simuler(List<TacheIncertaine> taches, LocalDate debutProjet, LocalDate echeance,
                            int nbSimulations, long seed) {
        if (taches.isEmpty()) {
            throw new IllegalStateException("Aucune tâche à simuler");
        }
        if (nbSimulations < 1) {
            throw new IllegalArgumentException("Il faut au moins une simulation");
        }

        // Ordre fixe : la tâche n°k reçoit toujours le k-ème tirage (comparaison équitable).
        List<TacheIncertaine> ordonnees = new ArrayList<>(taches);
        ordonnees.sort(Comparator.comparing(TacheIncertaine::id));

        Random hasard = new Random(seed);
        LocalDate[] fins = new LocalDate[nbSimulations];
        Map<Long, Integer> nbCritique = new HashMap<>();
        for (TacheIncertaine t : ordonnees) nbCritique.put(t.id(), 0);

        for (int i = 0; i < nbSimulations; i++) {
            List<PlanningCalculator.Tache> tirage = new ArrayList<>(ordonnees.size());
            for (TacheIncertaine t : ordonnees) {
                int duree = tirerDuree(hasard.nextDouble(), t.optimiste(), t.probable(), t.pessimiste());
                tirage.add(new PlanningCalculator.Tache(t.id(), duree, t.predecesseurs()));
            }

            Map<Long, PlanningCalculator.Ligne> lignes = planning.calculer(tirage, debutProjet);
            LocalDate fin = null;
            for (PlanningCalculator.Ligne l : lignes.values()) {
                if (fin == null || l.finTot().isAfter(fin)) fin = l.finTot();
                if (l.critique()) nbCritique.merge(l.id(), 1, Integer::sum);
            }
            fins[i] = fin;
        }

        Arrays.sort(fins);

        Double probabilite = null;
        if (echeance != null) {
            int ok = 0;
            for (LocalDate f : fins) if (!f.isAfter(echeance)) ok++;
            probabilite = arrondi1(100.0 * ok / nbSimulations);
        }

        Map<LocalDate, Integer> comptes = new TreeMap<>();
        for (LocalDate f : fins) comptes.merge(f, 1, Integer::sum);
        List<Barre> distribution = new ArrayList<>();
        comptes.forEach((d, n) -> distribution.add(new Barre(d, n)));

        List<TacheSensible> sensibles = new ArrayList<>();
        for (TacheIncertaine t : ordonnees) {
            sensibles.add(new TacheSensible(t.id(), t.titre(), t.optimiste(), t.probable(), t.pessimiste(),
                    arrondi1(100.0 * nbCritique.get(t.id()) / nbSimulations)));
        }
        sensibles.sort(Comparator.comparingDouble(TacheSensible::criticitePourcent).reversed()
                .thenComparing(TacheSensible::id));

        return new Resultat(nbSimulations, fins[0], fins[nbSimulations - 1],
                percentile(fins, 0.50), percentile(fins, 0.80), percentile(fins, 0.90),
                probabilite, distribution, sensibles);
    }

    //---------------------------------------------
    // Loi triangulaire (min = optimiste, mode = probable, max = pessimiste) par inversion de la
    // fonction de répartition : u est un nombre aléatoire entre 0 et 1.
    // Résultat arrondi au jour, au minimum 1 jour ouvré.
    static int tirerDuree(double u, int optimiste, int probable, int pessimiste) {
        if (optimiste >= pessimiste) return Math.max(1, probable);
        double a = optimiste;
        double c = probable;
        double b = pessimiste;
        double fc = (c - a) / (b - a);
        double x = u < fc
                ? a + Math.sqrt(u * (b - a) * (c - a))
                : b - Math.sqrt((1 - u) * (b - a) * (b - c));
        return Math.max(1, (int) Math.round(x));
    }

    //---------------------------------------------
    // Date telle que p % des simulations se terminent à cette date ou avant (tableau déjà trié).
    static LocalDate percentile(LocalDate[] triees, double p) {
        int index = (int) Math.ceil(p * triees.length) - 1;
        index = Math.max(0, Math.min(triees.length - 1, index));
        return triees[index];
    }

    //---------------------------------------------
    // Nouvelle durée probable d'une tâche : l'optimiste et le pessimiste gardent la même proportion.
    // Retourne {optimiste, probable, pessimiste}, toujours cohérents (optimiste <= probable <= pessimiste).
    static int[] redimensionner(int optimiste, int probable, int pessimiste, int nouvelle) {
        double ratio = (double) nouvelle / probable;
        int nouvelOptimiste = Math.min(nouvelle, Math.max(1, (int) Math.round(optimiste * ratio)));
        int nouveauPessimiste = Math.max(nouvelle, (int) Math.round(pessimiste * ratio));
        return new int[] {nouvelOptimiste, nouvelle, nouveauPessimiste};
    }

    private static double arrondi1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
