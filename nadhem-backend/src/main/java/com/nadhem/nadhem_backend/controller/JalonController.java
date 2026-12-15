package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.JalonRequest;
import com.nadhem.nadhem_backend.dto.JalonResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.JalonService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/jalons")
public class JalonController {

    @Autowired
    private JalonService jalonService;
    //---------------------------------------------------------
    @GetMapping("/workspace/{workspaceId}")
    public List<JalonResponseDTO> getJalonsByWorkspace(@PathVariable Long workspaceId,
                                                       @AuthenticationPrincipal UserPrincipal principal) {
        return jalonService.getJalonsByWorkspace(principal.getUser().getId(), workspaceId);
    }
    //---------------------------------------------------------
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JalonResponseDTO createJalon(@Valid @RequestBody JalonRequest request,
                                        @RequestParam Long workspaceId,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        return jalonService.createJalon(principal.getUser().getId(), workspaceId, request);
    }
    //---------------------------------------------------------
    @PutMapping("/{id}")
    public JalonResponseDTO updateJalon(@PathVariable Long id,
                                        @Valid @RequestBody JalonRequest request,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        return jalonService.updateJalon(principal.getUser().getId(), id, request);
    }
    //---------------------------------------------------------
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteJalon(@PathVariable Long id,
                            @AuthenticationPrincipal UserPrincipal principal) {
        jalonService.deleteJalon(principal.getUser().getId(), id);
    }
}
