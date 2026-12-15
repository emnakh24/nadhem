package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.Colonne;

public interface CardRepository extends JpaRepository<Card, Long>{
	List<Card> findByColumn(Colonne colonne);

	// Toutes les cartes d'un espace (pour le planning).
	List<Card> findByColumn_Workspace_Id(Long workspaceId);
}
