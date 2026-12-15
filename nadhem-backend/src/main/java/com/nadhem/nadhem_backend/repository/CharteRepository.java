package com.nadhem.nadhem_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Charte;

public interface CharteRepository extends JpaRepository<Charte, Long> {
    Optional<Charte> findByWorkspaceId(Long workspaceId);
}
