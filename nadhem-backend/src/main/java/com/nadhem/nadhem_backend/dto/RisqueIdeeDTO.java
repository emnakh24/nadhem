package com.nadhem.nadhem_backend.dto;

// Une idée de risque proposée par l'IA (pré-mortem). Rien n'est enregistré tant que l'étudiant ne l'ajoute pas.
public record RisqueIdeeDTO(
        String evenement,
        String cause,
        String effet,
        int probabilite,      // 1 à 3
        int impact,           // 1 à 3
        String prevention,
        String planSecours) {
}
