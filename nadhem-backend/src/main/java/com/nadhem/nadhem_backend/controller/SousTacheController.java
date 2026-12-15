package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.SousTacheRequest;
import com.nadhem.nadhem_backend.dto.SousTacheResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.SousTacheService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/soustaches")
public class SousTacheController {

	@Autowired
	private SousTacheService sousTacheService;
	//---------------------------------------------------------
	@GetMapping("/{id}")
	public SousTacheResponseDTO getSousTacheById(@PathVariable Long id,
	                                             @AuthenticationPrincipal UserPrincipal principal) {
		return sousTacheService.getSousTacheDTO(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@GetMapping("/card/{cardId}")
	public List<SousTacheResponseDTO> getSousTachesByCard(@PathVariable Long cardId,
	                                                      @AuthenticationPrincipal UserPrincipal principal) {
		return sousTacheService.getSousTachesByCard(principal.getUser().getId(), cardId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public SousTacheResponseDTO createSousTache(@Valid @RequestBody SousTacheRequest request,
	                                            @RequestParam Long cardId,
	                                            @AuthenticationPrincipal UserPrincipal principal) {
		return sousTacheService.createSousTache(principal.getUser().getId(), cardId, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}")
	public SousTacheResponseDTO updateSousTache(@PathVariable Long id,
	                                            @Valid @RequestBody SousTacheRequest request,
	                                            @AuthenticationPrincipal UserPrincipal principal) {
		return sousTacheService.updateSousTache(principal.getUser().getId(), id, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}/toggle")
	public SousTacheResponseDTO toggleEstFaite(@PathVariable Long id,
	                                           @AuthenticationPrincipal UserPrincipal principal) {
		return sousTacheService.toggleEstFaite(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteSousTache(@PathVariable Long id,
	                            @AuthenticationPrincipal UserPrincipal principal) {
		sousTacheService.deleteSousTache(principal.getUser().getId(), id);
	}
}