package com.nadhem.nadhem_backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.WorkspaceResponseDTO;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.WorkspaceMembre;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.exception.WorkspaceNotFoundException;
import com.nadhem.nadhem_backend.repository.WorkspaceMembreRepository;
import com.nadhem.nadhem_backend.repository.WorkspaceRepository;

@Service
public class WorkspaceService {

	@Autowired
	private WorkspaceRepository workspaceRepository;

	@Autowired
	private WorkspaceMembreRepository workspaceMembreRepository;

	@Autowired
	private UserService userService;

	@Autowired
	private AccessControlService accessControlService;

	//---------------------------------------------
	// Conversion entité -> DTO (le rôle est celui de la personne connectée).
	public WorkspaceResponseDTO toDTO(Workspace w, Role role) {
		return new WorkspaceResponseDTO(
				w.getId(),
				w.getNom(),
				w.getDateCreation(),
				w.getProprietaire().getId(),
				role);
	}

	//---------------------------------------------
	// Uniquement les espaces dont la personne est membre.
	@Transactional(readOnly = true)
	public List<WorkspaceResponseDTO> getMesWorkspaces(Long userId) {
		User user = userService.getUserEntityById(userId);
		return workspaceMembreRepository.findByUser(user).stream()
				.map(m -> toDTO(m.getWorkspace(), m.getRole()))
				.toList();
	}

	//---------------------------------------------
	// Usage interne (autres services) : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
	public Workspace getWorkspaceById(Long id) {
	    return workspaceRepository.findById(id)
	            .orElseThrow(() -> new WorkspaceNotFoundException("Workspace non trouvé avec l'id : " + id));
	}

	//---------------------------------------------
	// Lecture : tout membre. On vérifie l'accès AVANT de chercher l'espace,
	// pour ne pas révéler à un étranger si un id existe ou non.
	@Transactional(readOnly = true)
	public WorkspaceResponseDTO getWorkspaceDTO(Long acteurId, Long id) {
		Role role = accessControlService.getRole(id, acteurId);
		return toDTO(getWorkspaceById(id), role);
	}

	//---------------------------------------------
	@Transactional
	public WorkspaceResponseDTO createWorkspace(String nom, Long proprietaireId) {
		User proprietaire = userService.getUserEntityById(proprietaireId);

		Workspace workspace = new Workspace();   // on ne prend QUE le nom envoyé par le client
		workspace.setNom(nom);
		workspace.setProprietaire(proprietaire);

		Workspace savedWorkspace = workspaceRepository.save(workspace);

		WorkspaceMembre membre = new WorkspaceMembre();
		membre.setWorkspace(savedWorkspace);
		membre.setUser(proprietaire);
		membre.setRole(Role.RESPONSABLE);
		workspaceMembreRepository.save(membre);

		return toDTO(savedWorkspace, Role.RESPONSABLE);
	}

	//-----------------------------------------------
	@Transactional
	public WorkspaceResponseDTO updateWorkspace(Long acteurId, Long id, String nom) {
		accessControlService.requireResponsable(id, acteurId);

		Workspace workspace = getWorkspaceById(id);
		workspace.setNom(nom);
		return toDTO(workspaceRepository.save(workspace), Role.RESPONSABLE);
	}

	//--------------------------------------------------------------
	@Transactional
	public void deleteWorkspace(Long acteurId, Long id) {
	    accessControlService.requireResponsable(id, acteurId);

	    Workspace workspace = getWorkspaceById(id);
	    workspaceMembreRepository.deleteByWorkspace(workspace);   // membres d'abord
	    workspaceRepository.delete(workspace);                    // le reste suit par cascade
	}
	
}