package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO;
import com.nadhem.nadhem_backend.dto.WorkspaceResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.SyntheseEnseignantService;

// Lecture seule : uniquement des GET.
@RestController
@RequestMapping("/api/enseignant")
public class EnseignantController {

	@Autowired
	private SyntheseEnseignantService syntheseEnseignantService;
	//---------------------------------------------------------
	@GetMapping("/espaces")
	public List<WorkspaceResponseDTO> getEspaces(@AuthenticationPrincipal UserPrincipal principal) {
		return syntheseEnseignantService.getEspacesEnseignant(principal.getUser().getId());
	}
	//---------------------------------------------------------
	@GetMapping("/espaces/{workspaceId}/synthese")
	public SyntheseEnseignantDTO getSynthese(@PathVariable Long workspaceId,
	                                         @AuthenticationPrincipal UserPrincipal principal) {
		return syntheseEnseignantService.getSynthese(principal.getUser().getId(), workspaceId);
	}
}
