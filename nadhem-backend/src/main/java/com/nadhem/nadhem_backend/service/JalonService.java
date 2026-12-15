package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.JalonRequest;
import com.nadhem.nadhem_backend.dto.JalonResponseDTO;
import com.nadhem.nadhem_backend.entity.Jalon;
import com.nadhem.nadhem_backend.entity.enume.StatutJalon;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.JalonRepository;

@Service
public class JalonService {

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private AccessControlService accessControlService;

    //---------------------------------------------
    // Règle du dossier : atteint si une date d'atteinte existe ; en retard si la date cible
    // est passée ; sinon à venir. Calculé, jamais stocké (D4).
    public static StatutJalon calculerStatut(LocalDate dateAtteinte, LocalDate dateCible, LocalDate aujourdhui) {
        if (dateAtteinte != null) return StatutJalon.ATTEINT;
        if (dateCible.isBefore(aujourdhui)) return StatutJalon.EN_RETARD;
        return StatutJalon.A_VENIR;
    }

    public JalonResponseDTO toDTO(Jalon j) {
        return new JalonResponseDTO(j.getId(), j.getWorkspace().getId(), j.getNom(), j.getDateCible(),
                j.getConditionPassage(), j.getLivrablesLies(), j.getDateAtteinte(),
                calculerStatut(j.getDateAtteinte(), j.getDateCible(), LocalDate.now()));
    }

    //---------------------------------------------
    // Usage interne : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
    private Jalon getJalonById(Long id) {
        return jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé avec l'id : " + id));
    }

    //---------------------------------------------
    public List<JalonResponseDTO> getJalonsByWorkspace(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);
        return jalonRepository.findByWorkspaceIdOrderByDateCibleAsc(workspaceId).stream()
                .map(this::toDTO)
                .toList();
    }

    //---------------------------------------------
    public JalonResponseDTO createJalon(Long acteurId, Long workspaceId, JalonRequest request) {
        accessControlService.requireWriter(workspaceId, acteurId);

        Jalon jalon = new Jalon();
        jalon.setWorkspace(workspaceService.getWorkspaceById(workspaceId));
        appliquer(jalon, request);
        return toDTO(jalonRepository.save(jalon));
    }

    //---------------------------------------------
    public JalonResponseDTO updateJalon(Long acteurId, Long id, JalonRequest request) {
        Jalon jalon = getJalonById(id);
        accessControlService.requireWriter(jalon.getWorkspace().getId(), acteurId);

        appliquer(jalon, request);
        return toDTO(jalonRepository.save(jalon));
    }

    //---------------------------------------------
    public void deleteJalon(Long acteurId, Long id) {
        Jalon jalon = getJalonById(id);
        accessControlService.requireWriter(jalon.getWorkspace().getId(), acteurId);

        jalonRepository.delete(jalon);
    }

    //---------------------------------------------
    private void appliquer(Jalon jalon, JalonRequest request) {
        jalon.setNom(request.getNom());
        jalon.setDateCible(request.getDateCible());
        jalon.setConditionPassage(request.getConditionPassage());
        jalon.setLivrablesLies(request.getLivrablesLies());
        jalon.setDateAtteinte(request.getDateAtteinte());
    }
}
