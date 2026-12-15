package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReponsesMethodeRequest {

    @NotBlank(message = "La réponse sur les besoins est obligatoire")
    @Pattern(regexp = "STABLES|PLUTOT_STABLES|EVOLUTIFS",
             message = "besoins doit valoir STABLES, PLUTOT_STABLES ou EVOLUTIFS")
    private String besoins;

    @NotBlank(message = "La réponse sur le risque est obligatoire")
    @Pattern(regexp = "FAIBLE|MOYEN|ELEVE",
             message = "risque doit valoir FAIBLE, MOYEN ou ELEVE")
    private String risque;

    @NotBlank(message = "La réponse sur les intégrations est obligatoire")
    @Pattern(regexp = "PEU|PLUSIEURS_COMPLEXES",
             message = "integrations doit valoir PEU ou PLUSIEURS_COMPLEXES")
    private String integrations;

    @NotBlank(message = "La réponse sur la disponibilité est obligatoire")
    @Pattern(regexp = "CONTINUE|PONCTUELLE|FIN_SEULEMENT",
             message = "disponibilite doit valoir CONTINUE, PONCTUELLE ou FIN_SEULEMENT")
    private String disponibilite;

    @NotBlank(message = "La réponse sur le périmètre est obligatoire")
    @Pattern(regexp = "FLEXIBLE|FIXE",
             message = "perimetre doit valoir FLEXIBLE ou FIXE")
    private String perimetre;
}
