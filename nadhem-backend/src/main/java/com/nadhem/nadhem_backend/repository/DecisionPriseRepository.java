package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.DecisionPrise;

public interface DecisionPriseRepository extends JpaRepository<DecisionPrise, Long> {
    List<DecisionPrise> findByWorkspaceIdOrderByIdDesc(Long workspaceId);
}
