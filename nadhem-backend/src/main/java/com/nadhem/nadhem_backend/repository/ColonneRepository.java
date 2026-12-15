package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Colonne;
import com.nadhem.nadhem_backend.entity.Workspace;

public interface ColonneRepository extends JpaRepository<Colonne, Long>{
	List<Colonne> findByWorkspace(Workspace workspace);
}
