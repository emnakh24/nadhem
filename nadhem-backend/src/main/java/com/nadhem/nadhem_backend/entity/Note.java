package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@AllArgsConstructor
@Getter
@Setter
@NoArgsConstructor
@ToString(exclude = {"auteur", "workspace"})
@EqualsAndHashCode(of = "id")
public class Note {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String contenu;

	private LocalDate dateModif;

	@ManyToOne
	@JoinColumn(name = "ecrit_par", nullable = false)
	private User auteur;

	@ManyToOne
	@JoinColumn(name = "dans_workspace", nullable = false)
	private Workspace workspace;

	//a chaque creation
	@PrePersist
	protected void onCreate() {
		this.dateModif = LocalDate.now();
	}
	//a chaque update
	@PreUpdate
	protected void onUpdate() {
	    this.dateModif = LocalDate.now();
	}
}