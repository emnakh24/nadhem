package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.RisqueRequest;
import com.nadhem.nadhem_backend.dto.RisqueResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.RisqueService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/risques")
public class RisqueController {

    @Autowired
    private RisqueService risqueService;
    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}")
    public List<RisqueResponseDTO> getRisquesByWorkspace(@PathVariable Long workspaceId,
                                                         @AuthenticationPrincipal UserPrincipal principal) {
        return risqueService.getRisquesByWorkspace(principal.getUser().getId(), workspaceId);
    }
    //---------------------------------------------------------
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RisqueResponseDTO createRisque(@Valid @RequestBody RisqueRequest request,
                                          @RequestParam Long workspaceId,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        return risqueService.createRisque(principal.getUser().getId(), workspaceId, request);
    }
    //---------------------------------------------------------
    @PutMapping("/{id}")
    public RisqueResponseDTO updateRisque(@PathVariable Long id,
                                          @Valid @RequestBody RisqueRequest request,
                                          @AuthenticationPrincipal UserPrincipal principal) {
        return risqueService.updateRisque(principal.getUser().getId(), id, request);
    }
    //---------------------------------------------------------
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRisque(@PathVariable Long id,
                             @AuthenticationPrincipal UserPrincipal principal) {
        risqueService.deleteRisque(principal.getUser().getId(), id);
    }
}
