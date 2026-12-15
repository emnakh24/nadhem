package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Risque;

public interface RisqueRepository extends JpaRepository<Risque, Long> {
    List<Risque> findByWorkspaceId(Long workspaceId);
}
