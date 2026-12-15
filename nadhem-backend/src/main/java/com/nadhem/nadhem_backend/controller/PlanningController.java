package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.CardResponseDTO;
import com.nadhem.nadhem_backend.dto.PlanningRequest;
import com.nadhem.nadhem_backend.dto.PlanningResultatDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.PlanningService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/planning")
public class PlanningController {

    @Autowired
    private PlanningService planningService;
    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}")
    public PlanningResultatDTO getPlanning(@PathVariable Long workspaceId,
                                           @AuthenticationPrincipal UserPrincipal principal) {
        return planningService.getPlanning(principal.getUser().getId(), workspaceId);
    }
    //---------------------------------------------------------
    @PutMapping("/cards/{cardId}")
    public CardResponseDTO definirPlanning(@PathVariable Long cardId,
                                           @Valid @RequestBody PlanningRequest request,
                                           @AuthenticationPrincipal UserPrincipal principal) {
        return planningService.definirPlanning(principal.getUser().getId(), cardId, request);
    }
}
