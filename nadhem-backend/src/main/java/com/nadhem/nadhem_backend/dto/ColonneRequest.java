package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ColonneRequest {

    @NotBlank(message = "Le titre de la colonne est obligatoire")
    private String titre;

    private int ordre;

    private boolean finale;
}