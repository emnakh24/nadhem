package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class JalonRequest {

    @NotBlank(message = "Le nom du jalon est obligatoire")
    private String nom;

    @NotNull(message = "La date cible est obligatoire")
    private LocalDate dateCible;

    @Size(max = 1000, message = "La condition de passage ne doit pas dépasser 1000 caractères")
    private String conditionPassage;

    @Size(max = 1000, message = "Les livrables liés ne doivent pas dépasser 1000 caractères")
    private String livrablesLies;

    // Vide tant que le jalon n'est pas atteint. Mettre une date = jalon atteint ; la retirer = le rouvrir.
    private LocalDate dateAtteinte;
}
