package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.service.PlanningCalculator.Ligne;
import com.nadhem.nadhem_backend.service.PlanningCalculator.Tache;

/**
 * Simulateur « Et si… ? » : on ajoute un retard (en jours ouvrés) à la durée d'une tâche,
 * puis on recalcule dates, marges et chemin critique sur une COPIE en mémoire.
 * Les tâches reçues ne sont jamais modifiées. Classe sans accès à la base : testable sans Spring.
 */
@Service
public class SimulateurCalculator {

    public record Resultat(LocalDate finInitiale, LocalDate finSimulee, int differenceJoursOuvres,
                           int margeInitiale, boolean tacheCritique,
                           Map<Long, Ligne> avant, Map<Long, Ligne> apres) {
    }

    private final PlanningCalculator planning;

    public SimulateurCalculator(PlanningCalculator planning) {
        this.planning = planning;
    }

    //---------------------------------------------
    public Resultat simuler(List<Tache> taches, LocalDate debutProjet, Long tacheId, int retardJours) {
        if (retardJours < 1) {
            throw new IllegalArgumentException("Le retard doit être d'au moins 1 jour ouvré");
        }
        if (taches.stream().noneMatch(t -> t.id().equals(tacheId))) {
            throw new IllegalArgumentException("Tâche inconnue : " + tacheId);
        }

        Map<Long, Ligne> avant = planning.calculer(taches, debutProjet);

        // Copie en mémoire : seule la tâche ciblée change de durée.
        List<Tache> copie = new ArrayList<>();
        for (Tache t : taches) {
            if (t.id().equals(tacheId)) {
                copie.add(new Tache(t.id(), t.duree() + retardJours, new HashSet<>(t.predecesseurs())));
            } else {
                copie.add(t);
            }
        }
        Map<Long, Ligne> apres = planning.calculer(copie, debutProjet);

        LocalDate finInitiale = finProjet(avant);
        LocalDate finSimulee = finProjet(apres);
        int difference = finSimulee.isAfter(finInitiale)
                ? PlanningCalculator.joursOuvresEntre(finInitiale, finSimulee) : 0;

        Ligne ligne = avant.get(tacheId);
        return new Resultat(finInitiale, finSimulee, difference, ligne.marge(), ligne.critique(), avant, apres);
    }

    //---------------------------------------------
    static LocalDate finProjet(Map<Long, Ligne> lignes) {
        LocalDate fin = null;
        for (Ligne l : lignes.values()) {
            if (fin == null || l.finTot().isAfter(fin)) fin = l.finTot();
        }
        return fin;
    }
}
