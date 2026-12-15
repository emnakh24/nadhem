package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class WorkspaceRequest {

    @NotBlank(message = "Le nom de l'espace est obligatoire")
    private String nom;
}