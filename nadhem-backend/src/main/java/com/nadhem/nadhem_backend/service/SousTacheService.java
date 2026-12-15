package com.nadhem.nadhem_backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.SousTacheRequest;
import com.nadhem.nadhem_backend.dto.SousTacheResponseDTO;
import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.SousTache;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.SousTacheRepository;

@Service
public class SousTacheService {

	@Autowired
	private SousTacheRepository sousTacheRepository;

	@Autowired
	private CardService cardService;

	@Autowired
	private AccessControlService accessControlService;

	//---------------------------------------------
	public SousTacheResponseDTO toDTO(SousTache s) {
		return new SousTacheResponseDTO(s.getId(), s.getContenu(), s.isEstFaite(),
				s.getOrdre(), s.getCard().getId());
	}

	//---------------------------------------------
	// Usage interne : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
	public SousTache getSousTacheById(Long id) {
		return sousTacheRepository.findById(id)
				.orElseThrow(() -> new RessourceNotFoundException("Sous-tâche non trouvée avec l'id : " + id));
	}

	//---------------------------------------------
	private Long workspaceIdOf(SousTache s) {
		return s.getCard().getColumn().getWorkspace().getId();
	}

	//---------------------------------------------
	public SousTacheResponseDTO getSousTacheDTO(Long acteurId, Long id) {
		SousTache s = getSousTacheById(id);
		accessControlService.requireMember(workspaceIdOf(s), acteurId);
		return toDTO(s);
	}

	//---------------------------------------------
	public List<SousTacheResponseDTO> getSousTachesByCard(Long acteurId, Long cardId) {
		Card card = cardService.getCardById(cardId);
		accessControlService.requireMember(card.getColumn().getWorkspace().getId(), acteurId);

		return sousTacheRepository.findByCard(card).stream()
				.sorted(Comparator.comparingInt(SousTache::getOrdre))
				.map(this::toDTO)
				.toList();
	}

	//---------------------------------------------
	public SousTacheResponseDTO createSousTache(Long acteurId, Long cardId, SousTacheRequest request) {
		Card card = cardService.getCardById(cardId);
		accessControlService.requireWriter(card.getColumn().getWorkspace().getId(), acteurId);

		SousTache s = new SousTache();
		s.setContenu(request.getContenu());
		s.setOrdre(request.getOrdre());
		s.setCard(card);
		return toDTO(sousTacheRepository.save(s));
	}

	//-----------------------------------------------
	public SousTacheResponseDTO updateSousTache(Long acteurId, Long id, SousTacheRequest request) {
		SousTache s = getSousTacheById(id);
		accessControlService.requireWriter(workspaceIdOf(s), acteurId);

		s.setContenu(request.getContenu());
		s.setOrdre(request.getOrdre());
		return toDTO(sousTacheRepository.save(s));
	}

	//-----------------------------------------------
	// Cocher / décocher
	public SousTacheResponseDTO toggleEstFaite(Long acteurId, Long id) {
		SousTache s = getSousTacheById(id);
		accessControlService.requireWriter(workspaceIdOf(s), acteurId);

		s.setEstFaite(!s.isEstFaite());
		return toDTO(sousTacheRepository.save(s));
	}

	//--------------------------------------------------------------
	public void deleteSousTache(Long acteurId, Long id) {
		SousTache s = getSousTacheById(id);
		accessControlService.requireWriter(workspaceIdOf(s), acteurId);

		sousTacheRepository.delete(s);
	}
}