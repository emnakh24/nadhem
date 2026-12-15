package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.entity.enume.StatutInvitation;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InvitationResponseDTO {
    private Long id;
    private String email;
    private Role role;
    private StatutInvitation statut;
    private LocalDate dateExpiration;
    private Long workspaceId;
    private Long invitePar;
}