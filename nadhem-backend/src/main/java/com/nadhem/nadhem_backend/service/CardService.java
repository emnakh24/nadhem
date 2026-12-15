package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.CardRequest;
import com.nadhem.nadhem_backend.dto.CardResponseDTO;
import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.Colonne;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.CardRepository;

@Service
public class CardService {

	@Autowired
	private CardRepository cardRepository;

	@Autowired
	private ColonneService colonneService;

	@Autowired
	private UserService userService;

	@Autowired
	private AccessControlService accessControlService;

	//---------------------------------------------
	public CardResponseDTO toDTO(Card c) {
		return new CardResponseDTO(
				c.getId(),
				c.getTitre(),
				c.getDescription(),
				c.getDateEcheance(),
				c.getPriorite(),
				c.getOrdre(),
				c.getCreatedAt(),
				c.getColumn().getId(),
				c.getAssigneA() == null ? null : c.getAssigneA().getId(),
				c.getCreerPar().getId());
	}

	//---------------------------------------------
	private Long workspaceIdOf(Card card) {
		return card.getColumn().getWorkspace().getId();
	}

	//---------------------------------------------
	// Usage interne (SousTacheService) : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
	public Card getCardById(Long id) {
		return cardRepository.findById(id)
				.orElseThrow(() -> new RessourceNotFoundException("Card non trouvée avec l'id : " + id));
	}

	//---------------------------------------------
	public CardResponseDTO getCardDTO(Long acteurId, Long id) {
		Card card = getCardById(id);
		accessControlService.requireMember(workspaceIdOf(card), acteurId);
		return toDTO(card);
	}

	//---------------------------------------------
	public List<CardResponseDTO> getCardsByColonne(Long acteurId, Long colonneId) {
		Colonne colonne = colonneService.getColonneById(colonneId);
		accessControlService.requireMember(colonne.getWorkspace().getId(), acteurId);

		return cardRepository.findByColumn(colonne).stream()
				.sorted(Comparator.comparingInt(Card::getOrdre))
				.map(this::toDTO)
				.toList();
	}

	//---------------------------------------------
	public CardResponseDTO createCard(Long acteurId, Long colonneId, CardRequest request) {
		Colonne colonne = colonneService.getColonneById(colonneId);
		accessControlService.requireWriter(colonne.getWorkspace().getId(), acteurId);

		User creerPar = userService.getUserEntityById(acteurId);

		Card card = new Card();
		card.setTitre(request.getTitre());
		card.setDescription(request.getDescription());
		card.setDateEcheance(request.getDateEcheance());
		card.setPriorite(request.getPriorite());
		card.setOrdre(request.getOrdre());
		card.setColumn(colonne);
		card.setCreerPar(creerPar);
		return toDTO(cardRepository.save(card));
	}

	//-----------------------------------------------
	public CardResponseDTO updateCard(Long acteurId, Long id, CardRequest request) {
		Card card = getCardById(id);
		accessControlService.requireWriter(workspaceIdOf(card), acteurId);

		card.setTitre(request.getTitre());
		card.setDescription(request.getDescription());
		card.setDateEcheance(request.getDateEcheance());
		card.setPriorite(request.getPriorite());
		card.setOrdre(request.getOrdre());
		return toDTO(cardRepository.save(card));
	}

	//-----------------------------------------------
	public CardResponseDTO deplacerCard(Long acteurId, Long cardId, Long nouvelleColonneId) {
		Card card = getCardById(cardId);
		Long workspaceId = workspaceIdOf(card);
		accessControlService.requireWriter(workspaceId, acteurId);

		Colonne nouvelleColonne = colonneService.getColonneById(nouvelleColonneId);
		// Interdit de déplacer une carte vers la colonne d'un autre espace.
		if (!nouvelleColonne.getWorkspace().getId().equals(workspaceId)) {
			throw new AccesRefuseException("La colonne cible appartient à un autre espace");
		}

		// Colonne « finale » : la carte y entre -> date de fin réelle = aujourd'hui (si elle est vide).
		// Elle en sort -> la date de fin réelle est effacée (tâche rouverte).
		boolean etaitFinale = card.getColumn().isFinale();
		if (nouvelleColonne.isFinale() && card.getDateFinReelle() == null) {
			card.setDateFinReelle(LocalDate.now());
		} else if (etaitFinale && !nouvelleColonne.isFinale()) {
			card.setDateFinReelle(null);
		}

		card.setColumn(nouvelleColonne);
		return toDTO(cardRepository.save(card));
	}

	//-----------------------------------------------
	public CardResponseDTO assignerCard(Long acteurId, Long cardId, Long userId) {
		Card card = getCardById(cardId);
		Long workspaceId = workspaceIdOf(card);
		accessControlService.requireWriter(workspaceId, acteurId);

		// On ne peut assigner qu'un membre de l'espace.
		if (!accessControlService.isMember(workspaceId, userId)) {
			throw new RessourceNotFoundException("Cet utilisateur n'est pas membre de l'espace");
		}

		User user = userService.getUserEntityById(userId);
		card.setAssigneA(user);
		return toDTO(cardRepository.save(card));
	}

	//-----------------------------------------------
	public CardResponseDTO desassignerCard(Long acteurId, Long cardId) {
		Card card = getCardById(cardId);
		accessControlService.requireWriter(workspaceIdOf(card), acteurId);

		card.setAssigneA(null);
		return toDTO(cardRepository.save(card));
	}

	//--------------------------------------------------------------
	public void deleteCard(Long acteurId, Long id) {
		Card card = getCardById(id);
		accessControlService.requireWriter(workspaceIdOf(card), acteurId);

		cardRepository.delete(card);
	}
}