package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NoteResponseDTO {
    private Long id;
    private String contenu;
    private LocalDate dateModif;
    private Long auteurId;
    private String auteurNom;
    private Long workspaceId;
}