package com.nadhem.nadhem_backend.dto;

import com.nadhem.nadhem_backend.entity.enume.Role;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class InvitationRequest {

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "Format d'email invalide")
    private String email;

    // MEMBRE par défaut ; ENSEIGNANT autorisé ; RESPONSABLE refusé
    private Role role;
}