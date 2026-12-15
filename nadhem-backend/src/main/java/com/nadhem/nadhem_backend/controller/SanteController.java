package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nadhem.nadhem_backend.dto.SanteDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.SanteService;

@RestController
@RequestMapping("/api/sante")
public class SanteController {

    @Autowired
    private SanteService santeService;

    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}")
    public SanteDTO getSante(@PathVariable Long workspaceId,
                             @AuthenticationPrincipal UserPrincipal principal) {
        return santeService.getSante(principal.getUser().getId(), workspaceId);
    }
}
