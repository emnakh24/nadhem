package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class RegisterRequest {

	@NotBlank(message = "Le nom est obligatoire")
	private String nom;

	@Email(message = "Format d'email invalide")
	@NotBlank(message = "L'email est obligatoire")
	private String email;

	@NotBlank(message = "Le mot de passe est obligatoire")
	private String password;

	public String getNom() { return nom; }
	public void setNom(String nom) { this.nom = nom; }
	public String getEmail() { return email; }
	public void setEmail(String email) { this.email = email; }
	public String getPassword() { return password; }
	public void setPassword(String password) { this.password = password; }
}