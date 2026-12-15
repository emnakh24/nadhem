package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

public record PlanningResultatDTO(
        LocalDate debutProjet,
        LocalDate finProjet,
        List<Long> cheminCritique,
        List<TachePlanningDTO> taches,
        List<CarteSansDureeDTO> cartesSansDuree) {
}
