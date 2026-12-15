package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SimulationRequest {

    @NotNull(message = "La carte à retarder est obligatoire")
    private Long cardId;

    @NotNull(message = "Le retard est obligatoire")
    @Min(value = 1, message = "Le retard doit être d'au moins 1 jour ouvré")
    @Max(value = 365, message = "Le retard ne doit pas dépasser 365 jours ouvrés")
    private Integer retardJours;
}
