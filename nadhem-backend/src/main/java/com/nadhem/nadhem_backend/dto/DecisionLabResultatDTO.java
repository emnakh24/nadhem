package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

// Résultat Decision Lab : rien n'est enregistré en base.
public record DecisionLabResultatDTO(
        LocalDate debutProjet,
        LocalDate echeance,                   // échéance de la charte (peut être vide)
        int nbSimulations,
        ScenarioDTO initial,                  // situation actuelle
        ScenarioDTO modifie,                  // vide si aucune décision testée
        Double gainProbabilitePoints,         // modifié - initial, en points de pourcentage
        Integer gainJoursOuvresFin80,         // > 0 : la date à 80 % arrive plus tôt
        long graine) {                        // permet de rejouer exactement ces tirages

    public record BarreDTO(LocalDate date, int nombre) {
    }

    public record TacheSensibleDTO(
            Long id,
            String titre,
            int dureeOptimiste,
            int dureeProbable,
            int dureePessimiste,
            double criticitePourcent) {       // % des simulations où la tâche est sur le chemin critique
    }

    public record ScenarioDTO(
            LocalDate finMin,
            LocalDate finMax,
            LocalDate fin50,
            LocalDate fin80,
            LocalDate fin90,
            Double probabiliteAvantEcheance,  // vide si pas d'échéance
            List<BarreDTO> distribution,
            List<TacheSensibleDTO> tachesSensibles) {
    }
}
