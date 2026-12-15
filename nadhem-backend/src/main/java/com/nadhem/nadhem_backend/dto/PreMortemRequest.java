package com.nadhem.nadhem_backend.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Demande d'idées de risques à l'IA : un résumé du projet et les risques déjà connus (pour ne pas les répéter).
@Getter
@Setter
@NoArgsConstructor
public class PreMortemRequest {

    @NotBlank(message = "Le contexte du projet est obligatoire")
    @Size(max = 1800, message = "Le contexte est trop long")
    private String contexte;

    @Size(max = 40, message = "Trop de risques connus")
    private List<@Size(max = 300, message = "Un risque connu est trop long") String> risquesConnus;
}
