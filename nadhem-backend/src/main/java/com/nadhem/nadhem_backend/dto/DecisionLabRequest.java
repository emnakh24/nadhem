package com.nadhem.nadhem_backend.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Demande d'analyse Decision Lab : rien n'est enregistré, c'est un calcul.
@Getter
@Setter
@NoArgsConstructor
public class DecisionLabRequest {

    // Vide = 1000 simulations.
    @Min(value = 100, message = "Il faut au moins 100 simulations")
    @Max(value = 5000, message = "5000 simulations au maximum")
    private Integer nbSimulations;

    // Facultatif : rejouer exactement les mêmes tirages au hasard (utilisé pour appliquer une décision).
    private Long graine;

    // Décisions à tester ; vide = on calcule seulement la situation actuelle.
    @Valid
    private List<Modification> modifications;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class Modification {

        @NotNull(message = "La carte à modifier est obligatoire")
        private Long cardId;

        // Nouvelle durée probable ; les durées optimiste et pessimiste suivent la même proportion.
        @NotNull(message = "La nouvelle durée est obligatoire")
        @Min(value = 1, message = "La durée doit être d'au moins 1 jour ouvré")
        @Max(value = 365, message = "La durée ne doit pas dépasser 365 jours ouvrés")
        private Integer nouvelleDuree;
    }
}
