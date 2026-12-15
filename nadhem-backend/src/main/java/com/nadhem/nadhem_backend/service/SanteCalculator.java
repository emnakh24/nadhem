package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

/**
 * Indicateur de santé du projet (règles du dossier).
 *
 * Retard cumulé = somme des retards des tâches dont la fin prévue est passée,
 *                 divisée par la somme de leurs durées.
 * Vert   : moins de 10 % ET aucun risque fort ouvert.
 * Rouge  : plus de 25 % OU au moins deux risques forts ouverts.
 * Orange : le reste.
 * Seuils de départ, à ajuster après tests.
 *
 * Retard d'une tâche (en jours ouvrés) = écart entre sa fin prévue et sa fin réelle
 * (ou aujourd'hui si elle n'est pas terminée), jamais négatif.
 *
 * Classe sans accès à la base : testable avec JUnit sans Spring.
 */
@Service
public class SanteCalculator {

    public enum Couleur { VERT, ORANGE, ROUGE }

    // finReelle == null : la tâche n'est pas terminée.
    public record TacheSuivi(Long id, String titre, int duree, LocalDate finPrevue, LocalDate finReelle) {
    }

    public record TacheEvaluee(Long id, String titre, int duree, LocalDate finPrevue,
                               LocalDate finReelle, int retardJours) {
    }

    public record Resultat(Couleur couleur, int sommeRetards, int sommeDurees,
                           double retardCumulePourcent, long risquesFortsOuverts,
                           List<TacheEvaluee> taches) {
    }

    // Seuils (en pourcentage) et nombre de risques forts ouverts.
    static final int SEUIL_VERT_POURCENT = 10;
    static final int SEUIL_ROUGE_POURCENT = 25;
    static final long SEUIL_ROUGE_RISQUES = 2;

    //---------------------------------------------
    public Resultat evaluer(List<TacheSuivi> taches, long risquesFortsOuverts, LocalDate aujourdhui) {
        List<TacheEvaluee> evaluees = new ArrayList<>();
        int sommeRetards = 0;
        int sommeDurees = 0;

        for (TacheSuivi t : taches) {
            // On ne retient que les tâches dont la fin prévue est passée.
            if (!t.finPrevue().isBefore(aujourdhui)) continue;

            int retard = calculerRetard(t.finPrevue(), t.finReelle(), aujourdhui);
            evaluees.add(new TacheEvaluee(t.id(), t.titre(), t.duree(), t.finPrevue(), t.finReelle(), retard));
            sommeRetards += retard;
            sommeDurees += t.duree();
        }

        double pourcent = sommeDurees == 0 ? 0 : Math.round(1000.0 * sommeRetards / sommeDurees) / 10.0;
        return new Resultat(couleur(sommeRetards, sommeDurees, risquesFortsOuverts),
                sommeRetards, sommeDurees, pourcent, risquesFortsOuverts, evaluees);
    }

    //---------------------------------------------
    // Retard en jours ouvrés : 0 si la tâche est finie à temps (ou en avance).
    static int calculerRetard(LocalDate finPrevue, LocalDate finReelle, LocalDate aujourdhui) {
        LocalDate fin = finReelle != null ? finReelle : aujourdhui;
        if (!fin.isAfter(finPrevue)) return 0;
        return PlanningCalculator.joursOuvresEntre(finPrevue, fin);
    }

    //---------------------------------------------
    // Comparaisons faites sur des entiers (pas de division) pour éviter les erreurs d'arrondi :
    // retards / durées > 25 %  <=>  retards * 100 > 25 * durées.
    static Couleur couleur(int sommeRetards, int sommeDurees, long risquesFortsOuverts) {
        boolean plusDeSeuilRouge = sommeDurees > 0
                && (long) sommeRetards * 100 > (long) SEUIL_ROUGE_POURCENT * sommeDurees;
        if (risquesFortsOuverts >= SEUIL_ROUGE_RISQUES || plusDeSeuilRouge) {
            return Couleur.ROUGE;
        }

        boolean moinsDeSeuilVert = sommeDurees == 0
                || (long) sommeRetards * 100 < (long) SEUIL_VERT_POURCENT * sommeDurees;
        if (risquesFortsOuverts == 0 && moinsDeSeuilVert) {
            return Couleur.VERT;
        }

        return Couleur.ORANGE;
    }
}
