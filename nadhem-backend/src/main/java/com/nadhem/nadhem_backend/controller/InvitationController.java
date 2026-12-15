package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.InvitationRequest;
import com.nadhem.nadhem_backend.dto.InvitationResponseDTO;
import com.nadhem.nadhem_backend.dto.MembreResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.InvitationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/invitations")
public class InvitationController {

	@Autowired
	private InvitationService invitationService;
	//---------------------------------------------------------
	@GetMapping("/workspace/{workspaceId}")
	public List<InvitationResponseDTO> getInvitationsByWorkspace(@PathVariable Long workspaceId,
	                                                             @AuthenticationPrincipal UserPrincipal principal) {
		return invitationService.getInvitationsByWorkspace(principal.getUser().getId(), workspaceId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public InvitationResponseDTO creerInvitation(@Valid @RequestBody InvitationRequest request,
	                                             @RequestParam Long workspaceId,
	                                             @AuthenticationPrincipal UserPrincipal principal) {
		return invitationService.creerInvitation(principal.getUser().getId(), workspaceId, request);
	}
	//---------------------------------------------------------
	@PostMapping("/accepter")
	public MembreResponseDTO accepterInvitation(@RequestParam String token,
	                                            @AuthenticationPrincipal UserPrincipal principal) {
		return invitationService.accepterInvitation(token, principal.getUser().getId());
	}
	//---------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void annulerInvitation(@PathVariable Long id,
	                              @AuthenticationPrincipal UserPrincipal principal) {
		invitationService.annulerInvitation(principal.getUser().getId(), id);
	}
}