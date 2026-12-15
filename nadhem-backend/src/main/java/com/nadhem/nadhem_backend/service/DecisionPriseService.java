package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.AppliquerDecisionRequest;
import com.nadhem.nadhem_backend.dto.DecisionLabRequest;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO;
import com.nadhem.nadhem_backend.dto.DecisionPriseDTO;
import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.DecisionPrise;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.repository.CardRepository;
import com.nadhem.nadhem_backend.repository.DecisionPriseRepository;
import com.nadhem.nadhem_backend.repository.UsersRepository;

/**
 * Applique une décision testée dans Decision Lab, puis la garde dans l'historique.
 */
@Service
public class DecisionPriseService {

    @Autowired
    private DecisionPriseRepository decisionRepository;

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private CardService cardService;

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private AccessControlService accessControlService;

    @Autowired
    private DecisionLabService decisionLabService;

    //---------------------------------------------
    @Transactional
    public DecisionPriseDTO appliquer(Long acteurId, Long workspaceId, AppliquerDecisionRequest request) {
        accessControlService.requireWriter(workspaceId, acteurId);

        Card card = cardService.getCardById(request.getCardId());
        if (!card.getColumn().getWorkspace().getId().equals(workspaceId)) {
            throw new AccesRefuseException("Cette carte appartient à un autre espace");
        }
        if (card.getDuree() == null) {
            throw new IllegalStateException("Cette carte n'est pas planifiée");
        }
        if (card.getDateFinReelle() != null) {
            throw new IllegalStateException("Cette tâche est terminée : sa durée ne peut plus être modifiée");
        }
        int ancienne = card.getDuree();
        int nouvelle = request.getNouvelleDuree();
        if (nouvelle == ancienne) {
            throw new IllegalStateException("La nouvelle durée est identique à la durée actuelle");
        }

        // 1) Les chiffres AVANT application. Même graine que l'écran : mêmes résultats qu'affichés
        //    (tant que le projet n'a pas changé entre-temps).
        DecisionLabRequest lab = new DecisionLabRequest();
        lab.setNbSimulations(request.getNbSimulations());
        lab.setGraine(request.getGraine());
        DecisionLabRequest.Modification m = new DecisionLabRequest.Modification();
        m.setCardId(card.getId());
        m.setNouvelleDuree(nouvelle);
        lab.setModifications(List.of(m));
        DecisionLabResultatDTO resultat = decisionLabService.analyser(acteurId, workspaceId, lab);

        // 2) Application : nouvelle durée probable, l'optimiste et le pessimiste suivent la proportion.
        if (card.getDureeOptimiste() != null || card.getDureePessimiste() != null) {
            int opt = card.getDureeOptimiste() != null ? card.getDureeOptimiste() : ancienne;
            int pess = card.getDureePessimiste() != null ? card.getDureePessimiste() : ancienne;
            int[] d = MonteCarloCalculator.redimensionner(opt, ancienne, pess, nouvelle);
            if (card.getDureeOptimiste() != null) card.setDureeOptimiste(d[0]);
            if (card.getDureePessimiste() != null) card.setDureePessimiste(d[2]);
        }
        card.setDuree(nouvelle);
        cardRepository.save(card);

        // 3) Historique
        String auteur = usersRepository.findById(acteurId).map(User::getNom).orElse(null);
        DecisionPrise d = new DecisionPrise();
        d.setWorkspaceId(workspaceId);
        d.setCardId(card.getId());
        d.setTitreCarte(card.getTitre());
        d.setAncienneDuree(ancienne);
        d.setNouvelleDuree(nouvelle);
        d.setProbabiliteAvant(resultat.initial().probabiliteAvantEcheance());
        d.setProbabiliteApres(resultat.modifie().probabiliteAvantEcheance());
        d.setFin80Avant(resultat.initial().fin80());
        d.setFin80Apres(resultat.modifie().fin80());
        d.setNbSimulations(resultat.nbSimulations());
        d.setAuteurNom(auteur);
        d.setDateDecision(LocalDate.now());
        return versDto(decisionRepository.save(d));
    }

    //---------------------------------------------
    // Lecture : tout membre voit l'historique (le plus récent d'abord).
    @Transactional(readOnly = true)
    public List<DecisionPriseDTO> historique(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);
        return decisionRepository.findByWorkspaceIdOrderByIdDesc(workspaceId).stream()
                .map(this::versDto)
                .toList();
    }

    //---------------------------------------------
    private DecisionPriseDTO versDto(DecisionPrise d) {
        return new DecisionPriseDTO(d.getId(), d.getWorkspaceId(), d.getCardId(), d.getTitreCarte(),
                d.getAncienneDuree(), d.getNouvelleDuree(), d.getProbabiliteAvant(), d.getProbabiliteApres(),
                d.getFin80Avant(), d.getFin80Apres(), d.getNbSimulations(), d.getAuteurNom(), d.getDateDecision());
    }
}
