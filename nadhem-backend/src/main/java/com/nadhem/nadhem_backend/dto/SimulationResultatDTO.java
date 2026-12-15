package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

// Résultat d'une simulation : rien n'est enregistré en base.
public record SimulationResultatDTO(
        Long cardId,
        String titre,
        int retardJours,
        boolean critique,                 // la tâche était-elle sur le chemin critique avant la simulation ?
        int margeInitiale,                // sa marge avant, en jours ouvrés
        LocalDate finProjetInitiale,
        LocalDate finProjetSimulee,
        int differenceJoursOuvres,        // retard du projet causé par la simulation
        LocalDate echeance,               // échéance de la charte (peut être vide)
        boolean depasseEcheance,
        int joursOuvresAuDelaEcheance,
        List<Long> cheminCritiqueSimule,
        List<TacheSimuleeDTO> taches) {
}
