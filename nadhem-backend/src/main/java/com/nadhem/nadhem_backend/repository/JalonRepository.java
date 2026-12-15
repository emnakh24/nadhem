package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Jalon;

public interface JalonRepository extends JpaRepository<Jalon, Long> {
    List<Jalon> findByWorkspaceIdOrderByDateCibleAsc(Long workspaceId);
}
