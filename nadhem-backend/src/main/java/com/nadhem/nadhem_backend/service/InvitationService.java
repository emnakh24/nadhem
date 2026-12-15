package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.InvitationRequest;
import com.nadhem.nadhem_backend.dto.InvitationResponseDTO;
import com.nadhem.nadhem_backend.dto.MembreResponseDTO;
import com.nadhem.nadhem_backend.entity.Invitation;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.WorkspaceMembre;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.entity.enume.StatutInvitation;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.InvitationRepository;
import com.nadhem.nadhem_backend.repository.UsersRepository;

@Service
public class InvitationService {

	@Autowired
	private InvitationRepository invitationRepository;

	@Autowired
	private WorkspaceService workspaceService;

	@Autowired
	private UserService userService;

	@Autowired
	private UsersRepository usersRepository;

	@Autowired
	private WorkspaceMembreService workspaceMembreService;

	@Autowired
	private AccessControlService accessControlService;

	@Autowired
	private EmailService emailService;

	//---------------------------------------------
	// Le jeton n'est volontairement jamais renvoyé : il part uniquement par e-mail.
	public InvitationResponseDTO toDTO(Invitation i) {
		return new InvitationResponseDTO(
				i.getId(),
				i.getEmail(),
				i.getRole(),
				i.getStatut(),
				i.getDateExpiration(),
				i.getWorkspace().getId(),
				i.getInvitePar().getId());
	}

	//---------------------------------------------
	public List<InvitationResponseDTO> getInvitationsByWorkspace(Long acteurId, Long workspaceId) {
		accessControlService.requireResponsable(workspaceId, acteurId);

		Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
		return invitationRepository.findByWorkspace(workspace).stream()
				.map(this::toDTO)
				.toList();
	}

	//---------------------------------------------
	@Transactional
	public InvitationResponseDTO creerInvitation(Long acteurId, Long workspaceId, InvitationRequest request) {
		accessControlService.requireResponsable(workspaceId, acteurId);

		Role role = request.getRole() == null ? Role.MEMBRE : request.getRole();
		if (role == Role.RESPONSABLE) {
			throw new IllegalStateException("On ne peut inviter que comme membre ou enseignant");
		}

		String email = request.getEmail().trim().toLowerCase();

		// Déjà membre ?
		usersRepository.findByEmail(email).ifPresent(u -> {
			if (accessControlService.isMember(workspaceId, u.getId())) {
				throw new IllegalStateException("Cette personne est déjà membre de l'espace");
			}
		});

		// Déjà une invitation valide en attente ?
		if (invitationRepository.existsByWorkspaceIdAndEmailIgnoreCaseAndStatutAndDateExpirationGreaterThanEqual(
				workspaceId, email, StatutInvitation.EN_ATTENTE, LocalDate.now())) {
			throw new IllegalStateException("Une invitation est déjà en attente pour cet e-mail");
		}

		Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
		User invitant = userService.getUserEntityById(acteurId);

		Invitation invitation = new Invitation();
		invitation.setEmail(email);
		invitation.setRole(role);
		invitation.setWorkspace(workspace);
		invitation.setInvitePar(invitant);

		Invitation saved = invitationRepository.save(invitation);
		// @PrePersist génère le jeton, la date d'expiration et le statut EN_ATTENTE
		emailService.envoyerEmailInvitation(email, saved.getToken(), workspace.getNom());
		return toDTO(saved);
	}

	//-----------------------------------------------------------
	// noRollbackFor : pour que le statut EXPIREE soit bien enregistré avant de lancer l'erreur.
	@Transactional(noRollbackFor = IllegalStateException.class)
	public MembreResponseDTO accepterInvitation(String token, Long userId) {
		Invitation invitation = invitationRepository.findByToken(token)
				.orElseThrow(() -> new RessourceNotFoundException("Invitation invalide ou introuvable"));

		User user = userService.getUserEntityById(userId);

		// Seule la personne dont l'e-mail correspond peut accepter.
		if (!invitation.getEmail().equalsIgnoreCase(user.getEmail())) {
			throw new AccesRefuseException("Cette invitation n'est pas destinée à votre compte");
		}
		// L'e-mail du compte doit avoir été confirmé.
		if (!user.isEmailVerifie()) {
		    throw new AccesRefuseException("Vous devez d'abord vérifier votre e-mail");
		}
		if (invitation.getStatut() != StatutInvitation.EN_ATTENTE) {
			throw new IllegalStateException("Cette invitation a déjà été traitée ou a expiré");
		}
		if (invitation.getDateExpiration().isBefore(LocalDate.now())) {
			invitation.setStatut(StatutInvitation.EXPIREE);
			invitationRepository.save(invitation);
			throw new IllegalStateException("Cette invitation a expiré");
		}

		// On applique le rôle proposé dans l'invitation (et non toujours MEMBRE).
		WorkspaceMembre membre = workspaceMembreService.ajouterMembreInterne(
				invitation.getWorkspace().getId(), user.getId(), invitation.getRole());

		invitation.setStatut(StatutInvitation.ACCEPTEE);   // usage unique
		invitationRepository.save(invitation);
		return workspaceMembreService.toDTO(membre);
	}

	//--------------------------------------------------------------
	public void annulerInvitation(Long acteurId, Long id) {
		Invitation invitation = invitationRepository.findById(id)
				.orElseThrow(() -> new RessourceNotFoundException("Invitation non trouvée avec l'id : " + id));
		accessControlService.requireResponsable(invitation.getWorkspace().getId(), acteurId);

		invitationRepository.delete(invitation);
	}
}