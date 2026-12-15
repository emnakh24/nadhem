package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

public record TacheRetardDTO(
        Long id,
        String titre,
        int duree,
        LocalDate finPrevue,
        LocalDate finReelle,   // vide : tâche pas encore terminée
        int retardJours) {
}
