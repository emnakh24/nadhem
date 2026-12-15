package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.service.MonteCarloCalculator.TacheIncertaine;

/**
 * Copilot Nadhem, mode « Meilleur levier » : quelle décision améliore le plus les chances de finir à temps ?
 *
 * Méthode : pour chaque tâche qui peut agir sur la date de fin (jamais sur le chemin critique = inutile de la tester),
 * on essaie de la raccourcir de 1 puis de 2 jours, on relance le Monte Carlo avec les MÊMES tirages au hasard, et on
 * compare. Aucune IA : que du calcul, donc le résultat est reproductible et vérifiable.
 */
@Service
public class LevierCalculator {

    // Réductions testées (en jours ouvrés) et limites pour garder un calcul rapide.
    static final int[] REDUCTIONS = {1, 2};
    static final int NB_TACHES_TESTEES_MAX = 15;
    static final int NB_LEVIERS_MAX = 8;
    // Un gain plus petit que ça est considéré comme du bruit.
    static final double GAIN_MINIMAL_POINTS = 1.0;

    public record Option(int reductionJours, int nouvelleDuree, Double probabiliteApres, Double gainPoints,
                         LocalDate fin80Apres, int gainJoursFin80) {
    }

    public record Levier(Long id, String titre, int dureeActuelle, double criticitePourcent,
                         List<Option> options, double score) {
    }

    public record Resultat(MonteCarloCalculator.Resultat actuel, List<Levier> leviers,
                           List<String> sansEffet, int nbDecisionsTestees) {
    }

    private final MonteCarloCalculator monteCarlo;

    public LevierCalculator(MonteCarloCalculator monteCarlo) {
        this.monteCarlo = monteCarlo;
    }

    //---------------------------------------------
    // figees : tâches terminées (leur durée ne peut plus changer).
    public Resultat calculer(List<TacheIncertaine> taches, Set<Long> figees, LocalDate debut, LocalDate echeance,
                             int nbSimulations, long graine) {
        MonteCarloCalculator.Resultat actuel = monteCarlo.simuler(taches, debut, echeance, nbSimulations, graine);

        // Tâches à tester : sensibles (criticité > 0), pas terminées, les plus critiques d'abord.
        List<MonteCarloCalculator.TacheSensible> candidates = actuel.tachesSensibles().stream()
                .filter(t -> t.criticitePourcent() > 0 && !figees.contains(t.id()))
                .limit(NB_TACHES_TESTEES_MAX)
                .toList();

        // Calcul indépendant par tâche : on peut le faire en parallèle sans changer le résultat.
        List<Levier> evalues = candidates.parallelStream()
                .map(c -> evaluer(c, taches, actuel, debut, echeance, nbSimulations, graine))
                .toList();

        int nbTestees = evalues.stream().mapToInt(l -> l.options().size()).sum();

        List<Levier> utiles = new ArrayList<>();
        for (Levier l : evalues) {
            List<Option> bonnes = l.options().stream().filter(this::estUtile).toList();
            if (!bonnes.isEmpty()) utiles.add(l);
        }
        utiles.sort(Comparator.comparingDouble(Levier::score).reversed()
                .thenComparing(Comparator.comparingDouble(Levier::criticitePourcent).reversed())
                .thenComparing(Levier::id));
        List<Levier> leviers = utiles.size() > NB_LEVIERS_MAX ? utiles.subList(0, NB_LEVIERS_MAX) : utiles;

        // Tâches modifiables sans effet utile : elles ont de la marge (ou ne comptent presque jamais).
        List<Long> idsLeviers = utiles.stream().map(Levier::id).toList();
        List<String> sansEffet = taches.stream()
                .filter(t -> !figees.contains(t.id()) && !idsLeviers.contains(t.id()))
                .map(TacheIncertaine::titre)
                .toList();

        return new Resultat(actuel, List.copyOf(leviers), sansEffet, nbTestees);
    }

    //---------------------------------------------
    private Levier evaluer(MonteCarloCalculator.TacheSensible c, List<TacheIncertaine> taches,
                           MonteCarloCalculator.Resultat actuel, LocalDate debut, LocalDate echeance,
                           int nbSimulations, long graine) {
        List<Option> options = new ArrayList<>();
        for (int reduction : REDUCTIONS) {
            int nouvelle = c.probable() - reduction;
            if (nouvelle < 1) continue;

            List<TacheIncertaine> modifiees = new ArrayList<>(taches.size());
            for (TacheIncertaine t : taches) {
                if (t.id().equals(c.id())) {
                    int[] d = MonteCarloCalculator.redimensionner(t.optimiste(), t.probable(), t.pessimiste(), nouvelle);
                    modifiees.add(new TacheIncertaine(t.id(), t.titre(), d[0], d[1], d[2], t.predecesseurs()));
                } else {
                    modifiees.add(t);
                }
            }
            MonteCarloCalculator.Resultat apres = monteCarlo.simuler(modifiees, debut, echeance, nbSimulations, graine);

            Double gainPoints = null;
            if (actuel.probabiliteAvantEcheance() != null && apres.probabiliteAvantEcheance() != null) {
                gainPoints = Math.round((apres.probabiliteAvantEcheance() - actuel.probabiliteAvantEcheance()) * 10.0) / 10.0;
            }
            int gainJours = apres.fin80().isBefore(actuel.fin80())
                    ? PlanningCalculator.joursOuvresEntre(apres.fin80(), actuel.fin80())
                    : -PlanningCalculator.joursOuvresEntre(actuel.fin80(), apres.fin80());
            options.add(new Option(reduction, nouvelle, apres.probabiliteAvantEcheance(), gainPoints, apres.fin80(), gainJours));
        }

        double score = options.stream().mapToDouble(this::score).max().orElse(0);
        return new Levier(c.id(), c.titre(), c.probable(), c.criticitePourcent(), List.copyOf(options), score);
    }

    // Avec une échéance : le gain en points. Sans échéance : le gain en jours sur la date à 80 %.
    private double score(Option o) {
        return o.gainPoints() != null ? o.gainPoints() : o.gainJoursFin80();
    }

    private boolean estUtile(Option o) {
        return o.gainPoints() != null ? o.gainPoints() >= GAIN_MINIMAL_POINTS : o.gainJoursFin80() >= 1;
    }
}
