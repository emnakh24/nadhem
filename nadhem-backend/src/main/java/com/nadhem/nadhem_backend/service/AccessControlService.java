package com.nadhem.nadhem_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.entity.WorkspaceMembre;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.repository.WorkspaceMembreRepository;

@Service
public class AccessControlService {

    @Autowired
    private WorkspaceMembreRepository membreRepository;

    // Renvoie le rôle de l'utilisateur dans l'espace, ou refuse l'accès s'il n'en est pas membre.
    public Role getRole(Long workspaceId, Long userId) {
        return membreRepository.findByWorkspaceIdAndUserId(workspaceId, userId)
                .map(WorkspaceMembre::getRole)
                .orElseThrow(() -> new AccesRefuseException("Accès refusé à cet espace"));
    }

    // Lecture : tout membre de l'espace (responsable, membre ou enseignant).
    public void requireMember(Long workspaceId, Long userId) {
        getRole(workspaceId, userId);
    }

    // Écriture : responsable ou membre, jamais l'enseignant (lecture seule).
    public void requireWriter(Long workspaceId, Long userId) {
        if (getRole(workspaceId, userId) == Role.ENSEIGNANT) {
            throw new AccesRefuseException("L'enseignant a un accès en lecture seule");
        }
    }

    // Gestion des membres et des invitations : responsable seulement.
    public void requireResponsable(Long workspaceId, Long userId) {
        if (getRole(workspaceId, userId) != Role.RESPONSABLE) {
            throw new AccesRefuseException("Action réservée au responsable de l'espace");
        }
    }
    
    // Vrai si la personne est membre de l'espace (sans lancer d'exception).
    public boolean isMember(Long workspaceId, Long userId) {
        return membreRepository.findByWorkspaceIdAndUserId(workspaceId, userId).isPresent();
    }
}