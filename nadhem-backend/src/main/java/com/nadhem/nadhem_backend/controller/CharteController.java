package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.CharteRequest;
import com.nadhem.nadhem_backend.dto.CharteResponseDTO;
import com.nadhem.nadhem_backend.dto.MethodeResultatDTO;
import com.nadhem.nadhem_backend.dto.ReponsesMethodeRequest;
import com.nadhem.nadhem_backend.dto.SmartResultatDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.CharteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/charte")
public class CharteController {

    @Autowired
    private CharteService charteService;
    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}")
    public CharteResponseDTO getCharte(@PathVariable Long workspaceId,
                                       @AuthenticationPrincipal UserPrincipal principal) {
        return charteService.getCharte(principal.getUser().getId(), workspaceId);
    }
    //---------------------------------------------------------
    @PutMapping("/workspace/{workspaceId}")
    public CharteResponseDTO enregistrerCharte(@PathVariable Long workspaceId,
                                               @Valid @RequestBody CharteRequest request,
                                               @AuthenticationPrincipal UserPrincipal principal) {
        return charteService.enregistrerCharte(principal.getUser().getId(), workspaceId, request);
    }
    //---------------------------------------------------------
    // Aperçu SMART pendant la saisie : n'enregistre rien.
    @PostMapping("/verification-smart")
    public SmartResultatDTO verifierSmart(@Valid @RequestBody CharteRequest request) {
        return charteService.verifierSmart(request);
    }
    //---------------------------------------------------------
    @PutMapping("/workspace/{workspaceId}/methode")
    public MethodeResultatDTO choisirMethode(@PathVariable Long workspaceId,
                                             @Valid @RequestBody ReponsesMethodeRequest request,
                                             @AuthenticationPrincipal UserPrincipal principal) {
        return charteService.choisirMethode(principal.getUser().getId(), workspaceId, request);
    }
}
