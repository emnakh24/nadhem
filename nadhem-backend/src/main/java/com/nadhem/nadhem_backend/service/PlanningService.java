package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.CardResponseDTO;
import com.nadhem.nadhem_backend.dto.CarteSansDureeDTO;
import com.nadhem.nadhem_backend.dto.PlanningRequest;
import com.nadhem.nadhem_backend.dto.PlanningResultatDTO;
import com.nadhem.nadhem_backend.dto.TachePlanningDTO;
import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.Charte;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.CardRepository;
import com.nadhem.nadhem_backend.repository.CharteRepository;

@Service
public class PlanningService {

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private CharteRepository charteRepository;

    @Autowired
    private CardService cardService;

    @Autowired
    private AccessControlService accessControlService;

    @Autowired
    private PlanningCalculator calculator;

    //---------------------------------------------
    // Définit durée, prédécesseurs et dates réelles d'une carte (remplace l'existant).
    @Transactional
    public CardResponseDTO definirPlanning(Long acteurId, Long cardId, PlanningRequest request) {
        Card card = cardService.getCardById(cardId);
        Long workspaceId = card.getColumn().getWorkspace().getId();
        accessControlService.requireWriter(workspaceId, acteurId);

        if (request.getDateDebutReelle() != null && request.getDateFinReelle() != null
                && request.getDateFinReelle().isBefore(request.getDateDebutReelle())) {
            throw new IllegalStateException("La date de fin réelle doit être postérieure à la date de début réelle");
        }

        // Les trois durées doivent rester cohérentes : optimiste <= probable <= pessimiste.
        Integer duree = request.getDuree();
        Integer optimiste = request.getDureeOptimiste();
        Integer pessimiste = request.getDureePessimiste();
        if (duree == null && (optimiste != null || pessimiste != null)) {
            throw new IllegalStateException("Renseigne d'abord la durée probable de la carte");
        }
        if (optimiste != null && optimiste > duree) {
            throw new IllegalStateException("La durée optimiste doit être inférieure ou égale à la durée probable");
        }
        if (pessimiste != null && pessimiste < duree) {
            throw new IllegalStateException("La durée pessimiste doit être supérieure ou égale à la durée probable");
        }

        List<Card> cartes = cardRepository.findByColumn_Workspace_Id(workspaceId);
        Map<Long, Card> parId = cartes.stream().collect(Collectors.toMap(Card::getId, c -> c));

        Set<Long> nouveauxIds = request.getPredecesseurIds() == null
                ? new HashSet<>() : new HashSet<>(request.getPredecesseurIds());
        if (nouveauxIds.contains(cardId)) {
            throw new IllegalStateException("Une carte ne peut pas dépendre d'elle-même");
        }
        for (Long pid : nouveauxIds) {
            if (!parId.containsKey(pid)) {
                throw new RessourceNotFoundException("Prédécesseur introuvable dans cet espace : " + pid);
            }
        }

        // Refus des cycles : on teste le graphe avec la modification proposée.
        Map<Long, Set<Long>> graphe = new HashMap<>();
        for (Card c : cartes) {
            graphe.put(c.getId(), c.getPredecesseurs().stream().map(Card::getId).collect(Collectors.toSet()));
        }
        graphe.put(cardId, nouveauxIds);
        if (calculator.contientCycle(graphe)) {
            throw new IllegalStateException("Cycle de dépendances refusé");
        }

        card.setDuree(request.getDuree());
        card.setDureeOptimiste(request.getDureeOptimiste());
        card.setDureePessimiste(request.getDureePessimiste());

        card.setDateDebutReelle(request.getDateDebutReelle());
        card.setDateFinReelle(request.getDateFinReelle());
        if (card.getColumn().isFinale() && card.getDateFinReelle() == null) {
            card.setDateFinReelle(LocalDate.now());   // carte dans la colonne finale = terminée
        }
        card.getPredecesseurs().clear();
        for (Long pid : nouveauxIds) card.getPredecesseurs().add(parId.get(pid));
        return cardService.toDTO(cardRepository.save(card));
    }

    //---------------------------------------------
    // Planning de l'espace : dates au plus tôt / au plus tard, marges, chemin critique.
    @Transactional(readOnly = true)
    public PlanningResultatDTO getPlanning(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);

        LocalDate debut = charteRepository.findByWorkspaceId(workspaceId)
                .map(Charte::getDateDebut)
                .orElse(null);
        if (debut == null) {
            throw new IllegalStateException("Renseigne la date de début du projet dans la charte");
        }

        List<Card> cartes = cardRepository.findByColumn_Workspace_Id(workspaceId);
        List<Card> planifiees = cartes.stream().filter(c -> c.getDuree() != null).toList();

        List<PlanningCalculator.Tache> taches = new ArrayList<>();
        for (Card c : planifiees) {
            Set<Long> preds = c.getPredecesseurs().stream().map(Card::getId).collect(Collectors.toSet());
            taches.add(new PlanningCalculator.Tache(c.getId(), c.getDuree(), preds));
        }
        Map<Long, PlanningCalculator.Ligne> lignes = calculator.calculer(taches, debut);

        List<TachePlanningDTO> dtos = new ArrayList<>();
        LocalDate fin = debut;
        for (Card c : planifiees) {
            PlanningCalculator.Ligne l = lignes.get(c.getId());
            if (l.finTot().isAfter(fin)) fin = l.finTot();
            dtos.add(new TachePlanningDTO(c.getId(), c.getTitre(), c.getDuree(), idsPredecesseurs(c),
                    l.debutTot(), l.finTot(), l.debutTard(), l.finTard(), l.marge(), l.critique(),
                    c.getDateDebutReelle(), c.getDateFinReelle(),
                    c.getDureeOptimiste(), c.getDureePessimiste()));
        }
        dtos.sort(Comparator.comparing(TachePlanningDTO::debutPlusTot).thenComparing(TachePlanningDTO::id));

        List<Long> critique = dtos.stream().filter(TachePlanningDTO::critique).map(TachePlanningDTO::id).toList();
        List<CarteSansDureeDTO> sansDuree = cartes.stream()
                .filter(c -> c.getDuree() == null)
                .map(c -> new CarteSansDureeDTO(c.getId(), c.getTitre(), idsPredecesseurs(c)))
                .toList();

        return new PlanningResultatDTO(PlanningCalculator.prochainOuvre(debut), planifiees.isEmpty() ? null : fin,
                critique, dtos, sansDuree);
    }

    //---------------------------------------------
    private List<Long> idsPredecesseurs(Card c) {
        return c.getPredecesseurs().stream().map(Card::getId).sorted().toList();
    }
}
