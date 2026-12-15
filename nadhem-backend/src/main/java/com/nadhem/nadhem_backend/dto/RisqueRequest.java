package com.nadhem.nadhem_backend.dto;

import com.nadhem.nadhem_backend.entity.enume.StatutRisque;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RisqueRequest {

    @Size(max = 500, message = "La cause ne doit pas dépasser 500 caractères")
    private String cause;

    @NotBlank(message = "L'événement redouté est obligatoire")
    @Size(max = 500, message = "L'événement ne doit pas dépasser 500 caractères")
    private String evenement;

    @Size(max = 500, message = "L'effet ne doit pas dépasser 500 caractères")
    private String effet;

    @Min(value = 1, message = "La probabilité doit être entre 1 et 3")
    @Max(value = 3, message = "La probabilité doit être entre 1 et 3")
    private int probabilite;

    @Min(value = 1, message = "L'impact doit être entre 1 et 3")
    @Max(value = 3, message = "L'impact doit être entre 1 et 3")
    private int impact;

    @Size(max = 1000, message = "La prévention ne doit pas dépasser 1000 caractères")
    private String prevention;

    @Size(max = 1000, message = "Le plan de secours ne doit pas dépasser 1000 caractères")
    private String planSecours;

    // Facultatif : doit être membre de l'espace.
    private Long responsableId;

    // Facultatif : OUVERT par défaut à la création.
    private StatutRisque statut;
}
