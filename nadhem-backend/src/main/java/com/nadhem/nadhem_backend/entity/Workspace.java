package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;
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
import jakarta.persistence.PrePersist;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString(exclude = {"proprietaire", "colonnes", "invitations", "notes"})
public class Workspace {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String nom;

	private LocalDate dateCreation;

	@ManyToOne
	@JoinColumn(name = "proprietaire_id", nullable = false)
	private User proprietaire;

	@OneToMany(mappedBy = "workspace", cascade = CascadeType.REMOVE)
	private List<Colonne> colonnes = new ArrayList<>();

	@OneToMany(mappedBy = "workspace", cascade = CascadeType.REMOVE)
	private List<Invitation> invitations = new ArrayList<>();
	
	@OneToMany(mappedBy = "workspace")
	private List<Note> notes = new ArrayList<>();

	@PrePersist
	protected void onCreate() {
		this.dateCreation = LocalDate.now();
	}
}