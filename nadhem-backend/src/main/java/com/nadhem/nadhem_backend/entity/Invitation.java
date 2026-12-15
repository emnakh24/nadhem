package com.nadhem.nadhem_backend.entity;

import java.time.LocalDate;
import java.util.UUID;

import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.entity.enume.StatutInvitation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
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
@ToString(exclude = {"workspace", "invitePar"})
@EqualsAndHashCode(of = "id")
public class Invitation {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String email;

	@Column(nullable = false, unique = true)
	private String token;

	private LocalDate dateExpiration;

	@Enumerated(EnumType.STRING)
	private StatutInvitation statut;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Role role = Role.MEMBRE;
	
	@ManyToOne
	@JoinColumn(name = "workspace_id", nullable = false)
	private Workspace workspace;

	@ManyToOne
	@JoinColumn(name = "invite_par_id", nullable = false)
	private User invitePar;

	@PrePersist
	protected void onCreate() {
		this.token = UUID.randomUUID().toString();
		this.dateExpiration = LocalDate.now().plusDays(7);
		this.statut = StatutInvitation.EN_ATTENTE;
	}
}