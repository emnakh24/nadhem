package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Demande d'évaluation d'une réponse d'entraînement au jury (envoyée à l'IA).
@Getter
@Setter
@NoArgsConstructor
public class JuryEvaluationRequest {

    @NotBlank(message = "La question est obligatoire")
    @Size(max = 500, message = "La question est trop longue")
    private String question;

    @Size(max = 1500, message = "Le contexte est trop long")
    private String contexte;

    @Size(max = 800, message = "La piste est trop longue")
    private String piste;

    @NotBlank(message = "Écris ta réponse avant de la faire évaluer")
    @Size(max = 2000, message = "La réponse est trop longue (2000 caractères maximum)")
    private String reponse;
}
