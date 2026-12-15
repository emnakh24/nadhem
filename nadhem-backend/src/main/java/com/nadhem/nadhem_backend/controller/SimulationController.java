package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nadhem.nadhem_backend.dto.SimulationRequest;
import com.nadhem.nadhem_backend.dto.SimulationResultatDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.SimulateurService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/simulation")
public class SimulationController {

    @Autowired
    private SimulateurService simulateurService;

    //---------------------------------------------------------
    // POST car on envoie un corps, mais RIEN n'est enregistré : c'est un calcul.
    @PostMapping("/workspace/{workspaceId}")
    public SimulationResultatDTO simuler(@PathVariable Long workspaceId,
                                         @Valid @RequestBody SimulationRequest request,
                                         @AuthenticationPrincipal UserPrincipal principal) {
        return simulateurService.simuler(principal.getUser().getId(), workspaceId, request);
    }
}
