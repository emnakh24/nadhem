package com.nadhem.nadhem_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ColonneResponseDTO {
    private Long id;
    private String titre;
    private int ordre;
    private Long workspaceId;
    private boolean finale;
}