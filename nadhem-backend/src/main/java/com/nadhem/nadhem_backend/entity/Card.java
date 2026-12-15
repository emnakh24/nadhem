package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.nadhem.nadhem_backend.entity.enume.Priorite;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreRemove;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString(exclude = {"column", "assigneA", "creerPar", "sousTaches", "predecesseurs", "successeurs"})
@EqualsAndHashCode(of = "id")
public class Card {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	
	@Column(nullable = false)
	private String titre;
	
	@Column(nullable = false)
	private String description;
	
	@Column(nullable = false)
	private LocalDate dateEcheance;
	
	@Enumerated(EnumType.STRING)
	private Priorite priorite;
	
	private LocalDate createdAt;
	
	private int ordre;
	
	@ManyToOne
	@JoinColumn(name = "column_id", nullable = false)
	private Colonne column;
	
	@ManyToOne
	@JoinColumn(name="user_assigne")
	private User assigneA;
	
	@ManyToOne
	@JoinColumn(name="user_creerPar",nullable = false)
	private User creerPar;
	
	@OneToMany(mappedBy = "card", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<SousTache> sousTaches = new ArrayList<>();
	
	// ----- Planning (T9, décision D3 : le planning est porté par la carte) -----
	private Integer duree;              // en jours ouvrés ; vide = carte non planifiée
	private Integer dureeOptimiste;
	private Integer dureePessimiste;
	private LocalDate dateDebutReelle;
	private LocalDate dateFinReelle;

	@ManyToMany
	@JoinTable(name = "card_predecesseur",
			joinColumns = @JoinColumn(name = "card_id"),
			inverseJoinColumns = @JoinColumn(name = "predecesseur_id"))
	private Set<Card> predecesseurs = new HashSet<>();

	@ManyToMany(mappedBy = "predecesseurs")
	private Set<Card> successeurs = new HashSet<>();

	//---------------------------------------------------
	@PrePersist
    protected void onCreate() {
        this.createdAt = LocalDate.now();
    }

	// Quand une carte est supprimée, elle disparaît des dépendances des autres cartes.
	@PreRemove
	protected void detacherDesDependances() {
		for (Card s : new HashSet<>(successeurs)) {
			s.getPredecesseurs().remove(this);
		}
		predecesseurs.clear();
	}
}
