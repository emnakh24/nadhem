package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.PlanningResultatDTO;
import com.nadhem.nadhem_backend.dto.SimulationRequest;
import com.nadhem.nadhem_backend.dto.SimulationResultatDTO;
import com.nadhem.nadhem_backend.dto.TachePlanningDTO;
import com.nadhem.nadhem_backend.dto.TacheSimuleeDTO;
import com.nadhem.nadhem_backend.entity.Charte;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.CharteRepository;
import com.nadhem.nadhem_backend.service.PlanningCalculator.Ligne;

@Service
public class SimulateurService {

    @Autowired
    private PlanningService planningService;

    @Autowired
    private CharteRepository charteRepository;

    @Autowired
    private SimulateurCalculator calculator;

    //---------------------------------------------
    // Lecture seule : tout membre peut simuler (la simulation ne modifie rien).
    @Transactional(readOnly = true)
    public SimulationResultatDTO simuler(Long acteurId, Long workspaceId, SimulationRequest request) {
        // getPlanning vérifie l'accès (membre) et exige la date de début dans la charte.
        PlanningResultatDTO planning = planningService.getPlanning(acteurId, workspaceId);
        List<TachePlanningDTO> planifiees = planning.taches();
        if (planifiees.isEmpty()) {
            throw new IllegalStateException("Aucune carte planifiée dans cet espace");
        }

        Long cardId = request.getCardId();
        TachePlanningDTO cible = planifiees.stream()
                .filter(t -> t.id().equals(cardId))
                .findFirst()
                .orElseThrow(() -> new RessourceNotFoundException(
                        "Cette carte n'est pas planifiée dans cet espace : " + cardId));

        List<PlanningCalculator.Tache> taches = planifiees.stream()
                .map(t -> new PlanningCalculator.Tache(t.id(), t.duree(), new HashSet<>(t.predecesseurIds())))
                .toList();

        SimulateurCalculator.Resultat r =
                calculator.simuler(taches, planning.debutProjet(), cardId, request.getRetardJours());

        LocalDate echeance = charteRepository.findByWorkspaceId(workspaceId)
                .map(Charte::getEcheance)
                .orElse(null);
        boolean depasse = echeance != null && r.finSimulee().isAfter(echeance);
        int joursAuDela = depasse ? PlanningCalculator.joursOuvresEntre(echeance, r.finSimulee()) : 0;

        List<TacheSimuleeDTO> dtos = planifiees.stream()
                .map(t -> {
                    Ligne avant = r.avant().get(t.id());
                    Ligne apres = r.apres().get(t.id());
                    int decalage = apres.finTot().isAfter(avant.finTot())
                            ? PlanningCalculator.joursOuvresEntre(avant.finTot(), apres.finTot()) : 0;
                    return new TacheSimuleeDTO(t.id(), t.titre(), avant.finTot(), apres.finTot(),
                            decalage, apres.marge(), apres.critique());
                })
                .sorted(Comparator.comparing(TacheSimuleeDTO::finSimulee).thenComparing(TacheSimuleeDTO::id))
                .toList();

        List<Long> cheminCritique = dtos.stream()
                .filter(TacheSimuleeDTO::critiqueSimulee)
                .map(TacheSimuleeDTO::id)
                .toList();

        return new SimulationResultatDTO(cardId, cible.titre(), request.getRetardJours(),
                r.tacheCritique(), r.margeInitiale(), r.finInitiale(), r.finSimulee(),
                r.differenceJoursOuvres(), echeance, depasse, joursAuDela, cheminCritique, dtos);
    }
}
