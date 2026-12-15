package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nadhem.nadhem_backend.dto.UserResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

	@Autowired
	private UserService userService;

	//---------------------------------------------------------
	// Seule route sur les comptes : celui de la personne connectée.
	@GetMapping("/me")
	public UserResponseDTO getMonCompte(@AuthenticationPrincipal UserPrincipal principal) {
		return userService.getUserById(principal.getUser().getId());
	}
}