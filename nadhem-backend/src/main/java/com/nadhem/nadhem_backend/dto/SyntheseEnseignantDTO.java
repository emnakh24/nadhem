package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;
import java.util.List;

import com.nadhem.nadhem_backend.entity.enume.Methode;

// Vue de synthèse en lecture seule (T10 / F8). Toutes les valeurs sont calculées à la lecture, rien n'est stocké (D4).
public record SyntheseEnseignantDTO(
		Long workspaceId,
		String nom,
		int nombreMembres,
		CharteSynthese charte,          // null tant qu'aucune charte n'existe
		JalonsSynthese jalons,
		RisquesSynthese risques,
		List<ColonneSynthese> colonnes) {

	public record CharteSynthese(String objectif, LocalDate echeance, Methode methodeRecommandee,
			double scoreSmart, boolean smartConforme) {}

	// prochainJalon / prochaineDateCible : premier jalon « à venir » par date cible, null s'il n'y en a pas.
	public record JalonsSynthese(int total, int atteints, int enRetard, int aVenir,
			String prochainJalon, LocalDate prochaineDateCible) {}

	// fortsOuverts : score (probabilité × impact) au moins 6 et statut ouvert.
	public record RisquesSynthese(int total, int ouverts, int fortsOuverts) {}

	public record ColonneSynthese(String titre, int nombreCartes) {}
}
