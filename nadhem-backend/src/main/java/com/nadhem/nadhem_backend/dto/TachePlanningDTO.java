package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

public record TachePlanningDTO(
        Long id,
        String titre,
        int duree,
        List<Long> predecesseurIds,
        LocalDate debutPlusTot,
        LocalDate finPlusTot,
        LocalDate debutPlusTard,
        LocalDate finPlusTard,
        int marge,
        boolean critique,
        LocalDate dateDebutReelle,
        LocalDate dateFinReelle,
        Integer dureeOptimiste,
        Integer dureePessimiste) {
}
