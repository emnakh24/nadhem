package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.ColonneRequest;
import com.nadhem.nadhem_backend.dto.ColonneResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.ColonneService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/colonnes")
public class ColonneController {

	@Autowired
	private ColonneService colonneService;
	//---------------------------------------------------------
	@GetMapping("/{id}")
	public ColonneResponseDTO getColonneById(@PathVariable Long id,
	                                         @AuthenticationPrincipal UserPrincipal principal) {
		return colonneService.getColonneDTO(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@GetMapping("/workspace/{workspaceId}")
	public List<ColonneResponseDTO> getColonnesByWorkspace(@PathVariable Long workspaceId,
	                                                       @AuthenticationPrincipal UserPrincipal principal) {
		return colonneService.getColonnesByWorkspace(principal.getUser().getId(), workspaceId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public ColonneResponseDTO createColonne(@Valid @RequestBody ColonneRequest request,
	                                        @RequestParam Long workspaceId,
	                                        @AuthenticationPrincipal UserPrincipal principal) {
		return colonneService.createColonne(principal.getUser().getId(), workspaceId, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}")
	public ColonneResponseDTO updateColonne(@PathVariable Long id,
	                                        @Valid @RequestBody ColonneRequest request,
	                                        @AuthenticationPrincipal UserPrincipal principal) {
		return colonneService.updateColonne(principal.getUser().getId(), id, request);
	}
	//---------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteColonne(@PathVariable Long id,
	                          @AuthenticationPrincipal UserPrincipal principal) {
		colonneService.deleteColonne(principal.getUser().getId(), id);
	}
}