package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.NiveauRisque;
import com.nadhem.nadhem_backend.entity.enume.StatutRisque;

public record RisqueResponseDTO(
        Long id,
        Long workspaceId,
        String cause,
        String evenement,
        String effet,
        int probabilite,
        int impact,
        int score,
        NiveauRisque niveau,
        boolean fortOuvert,
        String prevention,
        String planSecours,
        Long responsableId,
        String responsableNom,
        StatutRisque statut,
        LocalDate dateCreation) {
}
