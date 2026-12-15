package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Methode;

public record CharteResponseDTO(
        Long id,
        Long workspaceId,
        String probleme,
        String perimetreInclus,
        String perimetreExclus,
        String objectif,
        String indicateurs,
        String ressources,
        String contraintes,
        LocalDate dateDebut,
        LocalDate echeance,
        Methode methodeRecommandee,
        String justificationMethode,
        ReponsesMethodeRequest reponses,
        SmartResultatDTO verificationSmart,
        LocalDate dateMaj) {
}
