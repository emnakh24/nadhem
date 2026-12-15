package com.nadhem.nadhem_backend.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Invitation;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.enume.StatutInvitation;

public interface InvitationRepository extends JpaRepository<Invitation, Long>{
	Optional<Invitation> findByToken(String token);
    List<Invitation> findByWorkspace(Workspace workspace);
    boolean existsByWorkspaceIdAndEmailIgnoreCaseAndStatutAndDateExpirationGreaterThanEqual(
            Long workspaceId, String email, StatutInvitation statut, LocalDate date);
}
