package com.nadhem.nadhem_backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.RisqueRequest;
import com.nadhem.nadhem_backend.dto.RisqueResponseDTO;
import com.nadhem.nadhem_backend.entity.Risque;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.enume.NiveauRisque;
import com.nadhem.nadhem_backend.entity.enume.StatutRisque;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.RisqueRepository;
import com.nadhem.nadhem_backend.repository.UsersRepository;

@Service
public class RisqueService {

    @Autowired
    private RisqueRepository risqueRepository;

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private AccessControlService accessControlService;

    //---------------------------------------------
    // Règles du dossier : score = probabilité × impact ; faible (1-2), moyenne (3-4), forte (6-9) ;
    // « risque fort ouvert » = score ≥ 6 et statut OUVERT. Calculés, jamais stockés (D4).
    public static int calculerScore(int probabilite, int impact) {
        return probabilite * impact;
    }

    public static NiveauRisque calculerNiveau(int score) {
        if (score >= 6) return NiveauRisque.FORTE;
        if (score >= 3) return NiveauRisque.MOYENNE;
        return NiveauRisque.FAIBLE;
    }

    public static boolean estFortOuvert(int score, StatutRisque statut) {
        return score >= 6 && statut == StatutRisque.OUVERT;
    }

    //---------------------------------------------
    public RisqueResponseDTO toDTO(Risque r) {
        int score = calculerScore(r.getProbabilite(), r.getImpact());
        User resp = r.getResponsable();
        return new RisqueResponseDTO(r.getId(), r.getWorkspace().getId(), r.getCause(), r.getEvenement(),
                r.getEffet(), r.getProbabilite(), r.getImpact(), score, calculerNiveau(score),
                estFortOuvert(score, r.getStatut()), r.getPrevention(), r.getPlanSecours(),
                resp == null ? null : resp.getId(), resp == null ? null : resp.getNom(),
                r.getStatut(), r.getDateCreation());
    }

    //---------------------------------------------
    private Risque getRisqueById(Long id) {
        return risqueRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Risque non trouvé avec l'id : " + id));
    }

    //---------------------------------------------
    // Trié par score décroissant (les plus graves d'abord).
    public List<RisqueResponseDTO> getRisquesByWorkspace(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);
        return risqueRepository.findByWorkspaceId(workspaceId).stream()
                .map(this::toDTO)
                .sorted(Comparator.comparingInt(RisqueResponseDTO::score).reversed()
                        .thenComparing(RisqueResponseDTO::id))
                .toList();
    }

    //---------------------------------------------
    public RisqueResponseDTO createRisque(Long acteurId, Long workspaceId, RisqueRequest request) {
        accessControlService.requireWriter(workspaceId, acteurId);

        Risque risque = new Risque();
        risque.setWorkspace(workspaceService.getWorkspaceById(workspaceId));
        appliquer(risque, workspaceId, request);
        return toDTO(risqueRepository.save(risque));
    }

    //---------------------------------------------
    public RisqueResponseDTO updateRisque(Long acteurId, Long id, RisqueRequest request) {
        Risque risque = getRisqueById(id);
        Long workspaceId = risque.getWorkspace().getId();
        accessControlService.requireWriter(workspaceId, acteurId);

        appliquer(risque, workspaceId, request);
        return toDTO(risqueRepository.save(risque));
    }

    //---------------------------------------------
    public void deleteRisque(Long acteurId, Long id) {
        Risque risque = getRisqueById(id);
        accessControlService.requireWriter(risque.getWorkspace().getId(), acteurId);

        risqueRepository.delete(risque);
    }

    //---------------------------------------------
    // Pour T9 (indicateur de santé) : nombre de risques forts ouverts, sans contrôle d'accès.
    public long compterFortsOuverts(Long workspaceId) {
        return risqueRepository.findByWorkspaceId(workspaceId).stream()
                .filter(r -> estFortOuvert(calculerScore(r.getProbabilite(), r.getImpact()), r.getStatut()))
                .count();
    }

    //---------------------------------------------
    private void appliquer(Risque risque, Long workspaceId, RisqueRequest request) {
        risque.setCause(request.getCause());
        risque.setEvenement(request.getEvenement());
        risque.setEffet(request.getEffet());
        risque.setProbabilite(request.getProbabilite());
        risque.setImpact(request.getImpact());
        risque.setPrevention(request.getPrevention());
        risque.setPlanSecours(request.getPlanSecours());
        if (request.getStatut() != null) {
            risque.setStatut(request.getStatut());
        }

        if (request.getResponsableId() == null) {
            risque.setResponsable(null);
        } else {
            if (!accessControlService.isMember(workspaceId, request.getResponsableId())) {
                throw new IllegalStateException("Le responsable du risque doit être membre de l'espace");
            }
            User responsable = usersRepository.findById(request.getResponsableId())
                    .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));
            risque.setResponsable(responsable);
        }
    }
}
