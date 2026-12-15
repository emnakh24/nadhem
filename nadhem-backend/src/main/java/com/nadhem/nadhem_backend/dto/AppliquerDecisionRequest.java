package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Applique pour de vrai une décision testée dans Decision Lab.
@Getter
@Setter
@NoArgsConstructor
public class AppliquerDecisionRequest {

    @NotNull(message = "La carte à modifier est obligatoire")
    private Long cardId;

    @NotNull(message = "La nouvelle durée est obligatoire")
    @Min(value = 1, message = "La durée doit être d'au moins 1 jour ouvré")
    @Max(value = 365, message = "La durée ne doit pas dépasser 365 jours ouvrés")
    private Integer nouvelleDuree;

    // Ceux de l'écran : le serveur rejoue les mêmes tirages, donc les mêmes chiffres qu'affichés.
    @Min(value = 100, message = "Il faut au moins 100 simulations")
    @Max(value = 5000, message = "5000 simulations au maximum")
    private Integer nbSimulations;

    private Long graine;
}
