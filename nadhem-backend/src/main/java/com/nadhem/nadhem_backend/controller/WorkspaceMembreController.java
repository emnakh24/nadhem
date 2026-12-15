package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.MembreResponseDTO;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.WorkspaceMembreService;

@RestController
@RequestMapping("/api/workspace-membres")
public class WorkspaceMembreController {

	@Autowired
	private WorkspaceMembreService workspaceMembreService;
	//---------------------------------------------------------
	@GetMapping("/workspace/{workspaceId}")
	public List<MembreResponseDTO> getMembresByWorkspace(@PathVariable Long workspaceId,
	                                                     @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceMembreService.getMembresByWorkspace(principal.getUser().getId(), workspaceId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public MembreResponseDTO ajouterMembre(@RequestParam Long workspaceId,
	                                       @RequestParam Long userId,
	                                       @RequestParam Role role,
	                                       @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceMembreService.ajouterMembre(principal.getUser().getId(), workspaceId, userId, role);
	}
	//---------------------------------------------------------
	@PutMapping("/role")
	public MembreResponseDTO changerRole(@RequestParam Long workspaceId,
	                                     @RequestParam Long userId,
	                                     @RequestParam Role nouveauRole,
	                                     @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceMembreService.changerRole(principal.getUser().getId(), workspaceId, userId, nouveauRole);
	}
	//---------------------------------------------------------
	@DeleteMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void retirerMembre(@RequestParam Long workspaceId,
	                          @RequestParam Long userId,
	                          @AuthenticationPrincipal UserPrincipal principal) {
		workspaceMembreService.retirerMembre(principal.getUser().getId(), workspaceId, userId);
	}
}