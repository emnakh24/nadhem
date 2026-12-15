package com.nadhem.nadhem_backend.entity;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReponsesMethode {
	private String besoins;        // STABLES, PLUTOT_STABLES, EVOLUTIFS
	private String risque;         // FAIBLE, MOYEN, ELEVE
	private String integrations;   // PEU, PLUSIEURS_COMPLEXES
	private String disponibilite;  // CONTINUE, PONCTUELLE, FIN_SEULEMENT
	private String perimetre;      // FLEXIBLE, FIXE
}