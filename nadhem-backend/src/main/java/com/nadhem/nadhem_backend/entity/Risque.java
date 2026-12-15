package com.nadhem.nadhem_backend.entity;

import jakarta.persistence.Entity;
import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Methode;
import com.nadhem.nadhem_backend.entity.enume.StatutRisque;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;

import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
@ToString(exclude = {"workspace", "responsable"})
@EqualsAndHashCode(of = "id")
public class Risque {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne
	@JoinColumn(name = "workspace_id", nullable = false)
	private Workspace workspace;

	@Column(length = 500) 
	private String cause;
	
	@Column(length = 500) 
	private String evenement;
	
	@Column(length = 500) 
	private String effet;

	@Min(1) @Max(3)
	@Column(nullable = false)
	private int probabilite;

	@Min(1) @Max(3)
	@Column(nullable = false)
	private int impact;

	@Column(length = 1000) 
	private String prevention;
	
	@Column(length = 1000) 
	private String planSecours;

	@ManyToOne
	@JoinColumn(name = "responsable_id")
	private User responsable;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private StatutRisque statut = StatutRisque.OUVERT;

	private LocalDate dateCreation;

	@PrePersist
	protected void onCreate() {
		this.dateCreation = LocalDate.now();
	}
}