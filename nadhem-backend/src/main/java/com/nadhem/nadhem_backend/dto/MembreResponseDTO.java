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
public class MembreResponseDTO {
    private Long id;
    private Long userId;
    private String nom;
    private String email;
    private Role role;
    private LocalDate dateAjout;
    private Long workspaceId;
}