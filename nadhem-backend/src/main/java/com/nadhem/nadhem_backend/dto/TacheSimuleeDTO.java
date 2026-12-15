package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

public record TacheSimuleeDTO(
        Long id,
        String titre,
        LocalDate finInitiale,
        LocalDate finSimulee,
        int decalageJoursOuvres,
        int margeSimulee,
        boolean critiqueSimulee) {
}
