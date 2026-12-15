package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = "workspace")
@EqualsAndHashCode(of = "id")
public class Jalon {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne
	@JoinColumn(name = "workspace_id", nullable = false)
	private Workspace workspace;

	@Column(nullable = false)
	private String nom;

	@Column(nullable = false)
	private LocalDate dateCible;

	@Column(length = 1000) 
	private String conditionPassage;
	
	@Column(length = 1000) 
	private String livrablesLies;

	private LocalDate dateAtteinte;   // vide tant que le jalon n'est pas atteint
}