package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

// Copilot, mode « Meilleur levier » : rien n'est enregistré en base.
public record LeviersResultatDTO(
        LocalDate debutProjet,
        LocalDate echeance,                   // échéance de la charte (peut être vide)
        int nbSimulations,
        long graine,                          // permet de rejouer exactement ces tirages (pour appliquer)
        Double probabiliteActuelle,           // vide si pas d'échéance
        LocalDate fin80Actuelle,
        List<LevierDTO> leviers,              // du meilleur au moins bon
        List<String> tachesSansEffet,         // tâches modifiables dont le raccourcissement ne change rien
        int nbDecisionsTestees) {

    public record LevierDTO(
            Long cardId,
            String titre,
            int dureeActuelle,
            double criticitePourcent,         // % des simulations où la tâche est sur le chemin critique
            List<OptionLevierDTO> options) {
    }

    public record OptionLevierDTO(
            int reductionJours,
            int nouvelleDuree,
            Double probabiliteApres,
            Double gainPoints,                // vide si pas d'échéance
            LocalDate fin80Apres,
            int gainJoursFin80) {             // > 0 : la date à 80 % arrive plus tôt
    }
}
