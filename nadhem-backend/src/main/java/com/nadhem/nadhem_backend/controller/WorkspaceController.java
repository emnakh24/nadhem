package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.WorkspaceRequest;
import com.nadhem.nadhem_backend.dto.WorkspaceResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.WorkspaceService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

	@Autowired
	private WorkspaceService workspaceService;
	//-------------------------------------------------------------------------
	@GetMapping
	public List<WorkspaceResponseDTO> getMesWorkspaces(@AuthenticationPrincipal UserPrincipal principal) {
		return workspaceService.getMesWorkspaces(principal.getUser().getId());
	}
	//-------------------------------------------------------------------------
	@GetMapping("/{id}")
	public WorkspaceResponseDTO getWorkspaceById(@PathVariable Long id,
	                                             @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceService.getWorkspaceDTO(principal.getUser().getId(), id);
	}
	//-------------------------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public WorkspaceResponseDTO createWorkspace(@Valid @RequestBody WorkspaceRequest request,
	                                            @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceService.createWorkspace(request.getNom(), principal.getUser().getId());
	}
	//-------------------------------------------------------------------------
	@PutMapping("/{id}")
	public WorkspaceResponseDTO updateWorkspace(@PathVariable Long id,
	                                            @Valid @RequestBody WorkspaceRequest request,
	                                            @AuthenticationPrincipal UserPrincipal principal) {
		return workspaceService.updateWorkspace(principal.getUser().getId(), id, request.getNom());
	}
	//-------------------------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteWorkspace(@PathVariable Long id,
	                            @AuthenticationPrincipal UserPrincipal principal) {
		workspaceService.deleteWorkspace(principal.getUser().getId(), id);
	}
}