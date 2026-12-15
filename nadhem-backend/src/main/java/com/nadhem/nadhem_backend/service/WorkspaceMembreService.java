
package com.nadhem.nadhem_backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.MembreResponseDTO;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.WorkspaceMembre;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.WorkspaceMembreRepository;

@Service
public class WorkspaceMembreService {

    @Autowired
    private WorkspaceMembreRepository workspaceMembreRepository;

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private UserService userService;

    @Autowired
    private AccessControlService accessControlService;

    //---------------------------------------------
    // Conversion entité -> DTO
    public MembreResponseDTO toDTO(WorkspaceMembre m) {
        return new MembreResponseDTO(
                m.getId(),
                m.getUser().getId(),
                m.getUser().getNom(),
                m.getUser().getEmail(),
                m.getRole(),
                m.getDateAjout(),
                m.getWorkspace().getId());
    }

    //---------------------------------------------
    // Afficher les membres : accessible à tout membre.
    @Transactional(readOnly = true)
    public List<MembreResponseDTO> getMembresByWorkspace(
            Long acteurId, Long workspaceId) {

        accessControlService.requireMember(workspaceId, acteurId);

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        return workspaceMembreRepository.findByWorkspace(workspace)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    //---------------------------------------------
    // Seul le responsable peut ajouter directement un membre.
    @Transactional
    public MembreResponseDTO ajouterMembre(
            Long acteurId, Long workspaceId, Long userId, Role role) {

        accessControlService.requireResponsable(workspaceId, acteurId);

        verifierRoleAttribuable(role);

        return toDTO(ajouterMembreInterne(workspaceId, userId, role));
    }

    //---------------------------------------------
    // Usage interne : acceptation d'une invitation.
    // Ne pas appeler directement depuis un contrôleur.
    @Transactional
    public WorkspaceMembre ajouterMembreInterne(
            Long workspaceId, Long userId, Role role) {

        verifierRoleAttribuable(role);

        if (accessControlService.isMember(workspaceId, userId)) {
            throw new IllegalStateException(
                    "Cet utilisateur est déjà membre de l'espace");
        }

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
        User user = userService.getUserEntityById(userId);

        WorkspaceMembre membre = new WorkspaceMembre();
        membre.setWorkspace(workspace);
        membre.setUser(user);
        membre.setRole(role);

        return workspaceMembreRepository.save(membre);
    }

    //---------------------------------------------
    // Modifier le rôle d'un membre.
    @Transactional
    public MembreResponseDTO changerRole(
            Long acteurId, Long workspaceId, Long userId, Role nouveauRole) {

        accessControlService.requireResponsable(workspaceId, acteurId);

        verifierRoleAttribuable(nouveauRole);

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        interdireSiProprietaire(workspace, userId);

        User user = userService.getUserEntityById(userId);

        WorkspaceMembre membre = workspaceMembreRepository
                .findByWorkspaceAndUser(workspace, user)
                .orElseThrow(() -> new RessourceNotFoundException(
                        "Cet utilisateur n'est pas membre de ce workspace"));

        membre.setRole(nouveauRole);

        return toDTO(workspaceMembreRepository.save(membre));
    }

    //---------------------------------------------
    // Retirer un membre.
    @Transactional
    public void retirerMembre(
            Long acteurId, Long workspaceId, Long userId) {

        accessControlService.requireResponsable(workspaceId, acteurId);

        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        interdireSiProprietaire(workspace, userId);

        User user = userService.getUserEntityById(userId);

        WorkspaceMembre membre = workspaceMembreRepository
                .findByWorkspaceAndUser(workspace, user)
                .orElseThrow(() -> new RessourceNotFoundException(
                        "Cet utilisateur n'est pas membre de ce workspace"));

        workspaceMembreRepository.delete(membre);
    }

    //---------------------------------------------
    // Le propriétaire ne peut ni être rétrogradé ni être retiré.
    private void interdireSiProprietaire(
            Workspace workspace, Long userId) {

        if (workspace.getProprietaire().getId().equals(userId)) {
            throw new AccesRefuseException(
                    "Le propriétaire de l'espace ne peut pas être modifié ni retiré");
        }
    }

    //---------------------------------------------
    // Le rôle RESPONSABLE est réservé au propriétaire.
    private void verifierRoleAttribuable(Role role) {

        if (role == null || role == Role.RESPONSABLE) {
            throw new IllegalStateException(
                    "Le rôle RESPONSABLE est réservé au propriétaire de l'espace");
        }
    }
}
