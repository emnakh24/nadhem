package com.nadhem.nadhem_backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.ColonneRequest;
import com.nadhem.nadhem_backend.dto.ColonneResponseDTO;
import com.nadhem.nadhem_backend.entity.Colonne;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.ColonneRepository;

@Service
public class ColonneService {

	@Autowired
	private ColonneRepository colonneRepository;

	@Autowired
	private WorkspaceService workspaceService;

	@Autowired
	private AccessControlService accessControlService;

	//---------------------------------------------
	public ColonneResponseDTO toDTO(Colonne c) {
		return new ColonneResponseDTO(c.getId(), c.getTitre(), c.getOrdre(), c.getWorkspace().getId(), c.isFinale());
	}

	//---------------------------------------------
	// Usage interne (CardService) : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
	public Colonne getColonneById(Long id) {
		return colonneRepository.findById(id)
				.orElseThrow(() -> new RessourceNotFoundException("Colonne non trouvée avec l'id : " + id));
	}

	//---------------------------------------------
	public ColonneResponseDTO getColonneDTO(Long acteurId, Long id) {
		Colonne colonne = getColonneById(id);
		accessControlService.requireMember(colonne.getWorkspace().getId(), acteurId);
		return toDTO(colonne);
	}

	//---------------------------------------------
	public List<ColonneResponseDTO> getColonnesByWorkspace(Long acteurId, Long workspaceId) {
		accessControlService.requireMember(workspaceId, acteurId);

		Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
		return colonneRepository.findByWorkspace(workspace).stream()
				.sorted(Comparator.comparingInt(Colonne::getOrdre))
				.map(this::toDTO)
				.toList();
	}

	//---------------------------------------------
	@Transactional
	public ColonneResponseDTO createColonne(Long acteurId, Long workspaceId, ColonneRequest request) {
		accessControlService.requireWriter(workspaceId, acteurId);

		Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
		Colonne colonne = new Colonne();
		colonne.setTitre(request.getTitre());
		colonne.setOrdre(request.getOrdre());
		colonne.setWorkspace(workspace);
		appliquerFinale(colonne, request.isFinale());
		return toDTO(colonneRepository.save(colonne));
	}

	//-----------------------------------------------
	@Transactional
	public ColonneResponseDTO updateColonne(Long acteurId, Long id, ColonneRequest request) {
		Colonne colonne = getColonneById(id);
		accessControlService.requireWriter(colonne.getWorkspace().getId(), acteurId);

		colonne.setTitre(request.getTitre());
		colonne.setOrdre(request.getOrdre());
		appliquerFinale(colonne, request.isFinale());
		return toDTO(colonneRepository.save(colonne));
	}

	//--------------------------------------------------------------
	// Une seule colonne « finale » par espace : en désigner une retire ce statut aux autres.
	private void appliquerFinale(Colonne colonne, boolean finale) {
		colonne.setFinale(finale);
		if (!finale) return;
		for (Colonne autre : colonneRepository.findByWorkspace(colonne.getWorkspace())) {
			if (autre.isFinale() && !autre.getId().equals(colonne.getId())) {
				autre.setFinale(false);
				colonneRepository.save(autre);
			}
		}
	}

	//--------------------------------------------------------------
	public void deleteColonne(Long acteurId, Long id) {
		Colonne colonne = getColonneById(id);
		accessControlService.requireWriter(colonne.getWorkspace().getId(), acteurId);

		colonneRepository.delete(colonne);
	}
}