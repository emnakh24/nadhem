package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.CardRequest;
import com.nadhem.nadhem_backend.dto.CardResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.CardService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/cards")
public class CardController {

	@Autowired
	private CardService cardService;
	//---------------------------------------------------------
	@GetMapping("/{id}")
	public CardResponseDTO getCardById(@PathVariable Long id,
	                                   @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.getCardDTO(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@GetMapping("/colonne/{colonneId}")
	public List<CardResponseDTO> getCardsByColonne(@PathVariable Long colonneId,
	                                               @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.getCardsByColonne(principal.getUser().getId(), colonneId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public CardResponseDTO createCard(@Valid @RequestBody CardRequest request,
	                                  @RequestParam Long colonneId,
	                                  @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.createCard(principal.getUser().getId(), colonneId, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}")
	public CardResponseDTO updateCard(@PathVariable Long id,
	                                  @Valid @RequestBody CardRequest request,
	                                  @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.updateCard(principal.getUser().getId(), id, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}/move")
	public CardResponseDTO deplacerCard(@PathVariable Long id,
	                                    @RequestParam Long nouvelleColonneId,
	                                    @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.deplacerCard(principal.getUser().getId(), id, nouvelleColonneId);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}/assign")
	public CardResponseDTO assignerCard(@PathVariable Long id,
	                                    @RequestParam Long userId,
	                                    @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.assignerCard(principal.getUser().getId(), id, userId);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}/unassign")
	public CardResponseDTO desassignerCard(@PathVariable Long id,
	                                       @AuthenticationPrincipal UserPrincipal principal) {
		return cardService.desassignerCard(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteCard(@PathVariable Long id,
	                       @AuthenticationPrincipal UserPrincipal principal) {
		cardService.deleteCard(principal.getUser().getId(), id);
	}
}