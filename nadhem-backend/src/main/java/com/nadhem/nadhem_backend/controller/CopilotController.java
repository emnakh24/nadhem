package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nadhem.nadhem_backend.dto.IaStatutDTO;
import com.nadhem.nadhem_backend.dto.JuryEvaluationDTO;
import com.nadhem.nadhem_backend.dto.JuryEvaluationRequest;
import com.nadhem.nadhem_backend.dto.PreMortemIaDTO;
import com.nadhem.nadhem_backend.dto.PreMortemRequest;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.IaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/copilot")
public class CopilotController {

    @Autowired
    private IaService iaService;

    //---------------------------------------------------------
    @GetMapping("/statut")
    public IaStatutDTO statut() {
        return new IaStatutDTO(iaService.disponible());
    }

    //---------------------------------------------------------
    // Jury virtuel : l'IA évalue la réponse d'entraînement de l'étudiant. Rien n'est enregistré.
    @PostMapping("/workspace/{workspaceId}/jury/evaluer")
    public JuryEvaluationDTO evaluer(@PathVariable Long workspaceId,
                                     @Valid @RequestBody JuryEvaluationRequest request,
                                     @AuthenticationPrincipal UserPrincipal principal) {
        return iaService.evaluerReponseJury(principal.getUser().getId(), workspaceId, request);
    }

    //---------------------------------------------------------
    // Pré-mortem : l'IA propose des causes d'échec propres au projet. Rien n'est enregistré.
    @PostMapping("/workspace/{workspaceId}/premortem")
    public PreMortemIaDTO premortem(@PathVariable Long workspaceId,
                                    @Valid @RequestBody PreMortemRequest request,
                                    @AuthenticationPrincipal UserPrincipal principal) {
        return iaService.proposerRisques(principal.getUser().getId(), workspaceId, request);
    }
}
