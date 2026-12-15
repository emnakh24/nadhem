package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

public record DecisionPriseDTO(
        Long id,
        Long workspaceId,
        Long cardId,
        String titreCarte,
        int ancienneDuree,
        int nouvelleDuree,
        Double probabiliteAvant,
        Double probabiliteApres,
        LocalDate fin80Avant,
        LocalDate fin80Apres,
        int nbSimulations,
        String auteurNom,
        LocalDate dateDecision) {
}
