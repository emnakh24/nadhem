package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Role;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceResponseDTO {
    private Long id;
    private String nom;
    private LocalDate dateCreation;
    private Long proprietaireId;
    private Role role; // le rôle de la personne connectée dans cet espace
}