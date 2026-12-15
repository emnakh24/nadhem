package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.StatutJalon;

public record JalonResponseDTO(
        Long id,
        Long workspaceId,
        String nom,
        LocalDate dateCible,
        String conditionPassage,
        String livrablesLies,
        LocalDate dateAtteinte,
        StatutJalon statut) {
}
