package com.nadhem.nadhem_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.RegisterRequest;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.security.JwtUtil;
import com.nadhem.nadhem_backend.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	@Autowired
	private UserService userService;

	@Autowired
	private AuthenticationManager authenticationManager;

	@Autowired
	private JwtUtil jwtUtil;

	@PostMapping("/register")
	public String register(@Valid @RequestBody RegisterRequest request) {
		User user = new User();
		user.setNom(request.getNom());
		user.setEmail(request.getEmail());
		user.setPassword(request.getPassword());

		userService.createUser(user);
		return "Compte créé. Vérifie ton email pour l'activer.";
	}

	@PostMapping("/login")
	public String login(@RequestBody LoginRequest request) {
		User user = userService.getUserEntityByEmail(request.getEmail());

		if (!user.isEmailVerifie()) {
			throw new IllegalStateException("Merci de vérifier ton email avant de te connecter");
		}

		authenticationManager.authenticate(
				new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
		);
		return jwtUtil.generateToken(request.getEmail());
	}

	@GetMapping("/verify")
	public String verifyEmail(@RequestParam String token) {
		userService.verifierEmail(token);
		return "Email vérifié avec succès !";
	}
	
}

class LoginRequest {
	private String email;
	private String password;

	public String getEmail() { return email; }
	public void setEmail(String email) { this.email = email; }
	public String getPassword() { return password; }
	public void setPassword(String password) { this.password = password; }
}