package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Methode;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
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
public class Charte {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@OneToOne
	@JoinColumn(name = "workspace_id", nullable = false, unique = true)
	private Workspace workspace;

	@Column(length = 1000) 
	private String probleme;
	
	@Column(length = 1000) 
	private String perimetreInclus;
	
	@Column(length = 1000) 
	private String perimetreExclus;
	
	@Column(length = 1000) 
	private String objectif;
	
	@Column(length = 1000) 
	private String indicateurs;
	
	@Column(length = 1000) 
	private String ressources;   // critère « Atteignable »
	
	@Column(length = 1000) 
	private String contraintes;  // critère « Réaliste »

	private LocalDate dateDebut;
	private LocalDate echeance;  // date de fin imposée

	@Enumerated(EnumType.STRING)
	private Methode methodeRecommandee;
	
	@Column(length = 2000) 
	private String justificationMethode;

	@Embedded
	@AttributeOverrides({
		@AttributeOverride(name = "besoins", column = @Column(name = "reponse_besoins")),
		@AttributeOverride(name = "risque", column = @Column(name = "reponse_risque")),
		@AttributeOverride(name = "integrations", column = @Column(name = "reponse_integrations")),
		@AttributeOverride(name = "disponibilite", column = @Column(name = "reponse_disponibilite")),
		@AttributeOverride(name = "perimetre", column = @Column(name = "reponse_perimetre"))
	})
	private ReponsesMethode reponses;

	private LocalDate dateMaj;

	@PrePersist
	@PreUpdate
	protected void onSave() {
		this.dateMaj = LocalDate.now();
	}
}