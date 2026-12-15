package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

import com.nadhem.nadhem_backend.service.SanteCalculator.Couleur;

// Valeurs calculées à la demande, jamais stockées (décision D4).
public record SanteDTO(
        Couleur couleur,
        double retardCumulePourcent,
        int sommeRetardsJours,
        int sommeDureesJours,
        long risquesFortsOuverts,
        LocalDate calculeLe,
        List<TacheRetardDTO> tachesEvaluees) {
}
