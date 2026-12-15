package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Tous les champs sont facultatifs : la charte peut être remplie petit à petit.
@Getter
@Setter
@NoArgsConstructor
public class CharteRequest {

    @Size(max = 1000, message = "Le problème ne doit pas dépasser 1000 caractères")
    private String probleme;
    @Size(max = 1000, message = "Le périmètre inclus ne doit pas dépasser 1000 caractères")
    private String perimetreInclus;
    @Size(max = 1000, message = "Le périmètre exclu ne doit pas dépasser 1000 caractères")
    private String perimetreExclus;
    @Size(max = 1000, message = "L'objectif ne doit pas dépasser 1000 caractères")
    private String objectif;
    @Size(max = 1000, message = "Les indicateurs ne doivent pas dépasser 1000 caractères")
    private String indicateurs;
    @Size(max = 1000, message = "Les ressources ne doivent pas dépasser 1000 caractères")
    private String ressources;
    @Size(max = 1000, message = "Les contraintes ne doivent pas dépasser 1000 caractères")
    private String contraintes;

    private LocalDate dateDebut;
    private LocalDate echeance;
}
