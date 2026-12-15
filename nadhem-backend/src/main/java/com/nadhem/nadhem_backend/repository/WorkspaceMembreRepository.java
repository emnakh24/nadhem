package com.nadhem.nadhem_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.WorkspaceMembre;

public interface WorkspaceMembreRepository extends JpaRepository<WorkspaceMembre, Long>{
	List<WorkspaceMembre> findByWorkspace(Workspace workspace);
    Optional<WorkspaceMembre> findByWorkspaceAndUser(Workspace workspace, User user);
	List<WorkspaceMembre> findByUser(User user);
	
	Optional<WorkspaceMembre> findByWorkspaceIdAndUserId(Long workspaceId, Long userId);
	void deleteByWorkspace(Workspace workspace);
}
