package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "users")
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@ToString(exclude = {
	"workspacesPossedes", "workspaceMembers", "cardsCreees",
	"cardsAssignees","notes","invitationsEnvoyees"
})
@EqualsAndHashCode(of = "id")
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String nom;

	@Column(nullable = false, unique = true)
	@Email(message = "Format d'email invalide")
	@NotBlank(message = "L'email est obligatoire")
	private String email;

	@JsonIgnore
	@Column(nullable = false)
	private String password;

	private LocalDate dateCreation;
//-----------------------------------------------------------
	@Column(nullable = false, columnDefinition = "bit default 0")
	private boolean emailVerifie = false;

	@Column(unique = true)
	@JsonIgnore
	private String tokenVerification;
//-----------------------------------------------------------
	// Workspaces dont ce user est le propriétaire
	@OneToMany(mappedBy = "proprietaire")
	private List<Workspace> workspacesPossedes = new ArrayList<>();

	// Appartenances aux workspaces (avec rôle) via WorkspaceMember
	@OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<WorkspaceMembre> workspaceMembers = new ArrayList<>();

	// Cards créées par ce user
	@OneToMany(mappedBy = "creerPar")
	private List<Card> cardsCreees = new ArrayList<>();

	// Cards assignées à ce user
	@OneToMany(mappedBy = "assigneA")
	private List<Card> cardsAssignees = new ArrayList<>();

	// Notes écrites par ce user
	@OneToMany(mappedBy = "auteur")
	private List<Note> notes = new ArrayList<>();

	// Invitations envoyées par ce user
	@OneToMany(mappedBy = "invitePar")
	private List<Invitation> invitationsEnvoyees = new ArrayList<>();

	@PrePersist
	protected void onCreate() {
		this.dateCreation = LocalDate.now();
	}
}