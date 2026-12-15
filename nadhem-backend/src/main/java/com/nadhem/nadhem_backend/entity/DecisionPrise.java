package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Une décision appliquée depuis Decision Lab : on garde la tâche, l'ancienne et la nouvelle durée,
 * et les chiffres de la prévision au moment de la décision.
 *
 * Volontairement sans clé étrangère : l'historique reste lisible même si la carte est supprimée
 * (le titre et le nom de l'auteur sont copiés au moment de la décision).
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class DecisionPrise {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private Long workspaceId;

	private Long cardId;

	@Column(nullable = false)
	private String titreCarte;

	@Column(nullable = false)
	private int ancienneDuree;

	@Column(nullable = false)
	private int nouvelleDuree;

	private Double probabiliteAvant;   // vide si l'espace n'a pas d'échéance
	private Double probabiliteApres;

	private LocalDate fin80Avant;      // date à 80 % avant / après la décision
	private LocalDate fin80Apres;

	@Column(nullable = false)
	private int nbSimulations;

	private String auteurNom;

	@Column(nullable = false)
	private LocalDate dateDecision;
}
