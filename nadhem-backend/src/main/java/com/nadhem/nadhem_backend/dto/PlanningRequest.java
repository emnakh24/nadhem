package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Remplace entièrement le planning de la carte : ce qui n'est pas envoyé est vidé.
@Getter
@Setter
@NoArgsConstructor
public class PlanningRequest {

    @Min(value = 1, message = "La durée doit être d'au moins 1 jour ouvré")
    @Max(value = 365, message = "La durée ne doit pas dépasser 365 jours ouvrés")
    private Integer duree;

    @Min(value = 1, message = "La durée doit être d'au moins 1 jour ouvré")
    @Max(value = 365, message = "La durée ne doit pas dépasser 365 jours ouvrés")
    private Integer dureeOptimiste;
    
    @Min(value = 1, message = "La durée doit être d'au moins 1 jour ouvré")
    @Max(value = 365, message = "La durée ne doit pas dépasser 365 jours ouvrés")
    private Integer dureePessimiste;
    
    private List<Long> predecesseurIds;

    private LocalDate dateDebutReelle;
    private LocalDate dateFinReelle;
}
