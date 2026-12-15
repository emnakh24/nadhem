package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nadhem.nadhem_backend.dto.AppliquerDecisionRequest;
import com.nadhem.nadhem_backend.dto.DecisionLabRequest;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO;
import com.nadhem.nadhem_backend.dto.DecisionPriseDTO;
import com.nadhem.nadhem_backend.dto.LeviersResultatDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.DecisionLabService;
import com.nadhem.nadhem_backend.service.DecisionPriseService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/decision-lab")
public class DecisionLabController {

    @Autowired
    private DecisionLabService decisionLabService;

    @Autowired
    private DecisionPriseService decisionPriseService;

    //---------------------------------------------------------
    // POST car on envoie un corps, mais RIEN n'est enregistré : c'est un calcul.
    @PostMapping("/workspace/{workspaceId}")
    public DecisionLabResultatDTO analyser(@PathVariable Long workspaceId,
                                           @Valid @RequestBody DecisionLabRequest request,
                                           @AuthenticationPrincipal UserPrincipal principal) {
        return decisionLabService.analyser(principal.getUser().getId(), workspaceId, request);
    }

    //---------------------------------------------------------
    // Copilot, mode « Meilleur levier » : teste les décisions possibles et les classe. Rien n'est enregistré.
    @PostMapping("/workspace/{workspaceId}/leviers")
    public LeviersResultatDTO leviers(@PathVariable Long workspaceId,
                                      @Valid @RequestBody DecisionLabRequest request,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        return decisionLabService.analyserLeviers(principal.getUser().getId(), workspaceId, request);
    }

    //---------------------------------------------------------
    // Applique pour de vrai la décision (durée de la carte modifiée) et l'ajoute à l'historique.
    @PostMapping("/workspace/{workspaceId}/appliquer")
    public DecisionPriseDTO appliquer(@PathVariable Long workspaceId,
                                      @Valid @RequestBody AppliquerDecisionRequest request,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        return decisionPriseService.appliquer(principal.getUser().getId(), workspaceId, request);
    }

    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}/historique")
    public List<DecisionPriseDTO> historique(@PathVariable Long workspaceId,
                                             @AuthenticationPrincipal UserPrincipal principal) {
        return decisionPriseService.historique(principal.getUser().getId(), workspaceId);
    }
}
