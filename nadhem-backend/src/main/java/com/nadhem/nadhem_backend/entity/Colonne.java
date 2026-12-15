package com.nadhem.nadhem_backend.entity;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@ToString
@EqualsAndHashCode(of = "id")
public class Colonne {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@Column(nullable =false )
	private String titre;
	private int ordre;

	// Colonne « Terminé » : une carte qui y entre est considérée comme terminée (indicateur de santé).
	// Une seule colonne finale par espace (imposé par ColonneService).
	@Column(nullable = false)
	private boolean finale;
	
	@ManyToOne
	@JoinColumn(nullable = false)
	private Workspace workspace;
	
	@OneToMany(mappedBy = "column", cascade = CascadeType.REMOVE)
	private List<Card> card = new ArrayList<>();
}
