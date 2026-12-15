package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SousTacheRequest {

    @NotBlank(message = "Le contenu de la sous-tâche est obligatoire")
    private String contenu;

    private int ordre;
}