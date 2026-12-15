package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.PlanningResultatDTO;
import com.nadhem.nadhem_backend.dto.SanteDTO;
import com.nadhem.nadhem_backend.dto.TacheRetardDTO;

@Service
public class SanteService {

    @Autowired
    private PlanningService planningService;

    @Autowired
    private RisqueService risqueService;

    @Autowired
    private SanteCalculator calculator;

    //---------------------------------------------
    // Lecture : tout membre de l'espace (y compris l'enseignant).
    @Transactional(readOnly = true)
    public SanteDTO getSante(Long acteurId, Long workspaceId) {
        // getPlanning vérifie l'accès (membre) et exige la date de début dans la charte.
        PlanningResultatDTO planning = planningService.getPlanning(acteurId, workspaceId);

        List<SanteCalculator.TacheSuivi> taches = planning.taches().stream()
                .map(t -> new SanteCalculator.TacheSuivi(
                        t.id(), t.titre(), t.duree(), t.finPlusTot(), t.dateFinReelle()))
                .toList();

        LocalDate aujourdhui = LocalDate.now();
        long fortsOuverts = risqueService.compterFortsOuverts(workspaceId);
        SanteCalculator.Resultat r = calculator.evaluer(taches, fortsOuverts, aujourdhui);

        List<TacheRetardDTO> details = r.taches().stream()
                .map(t -> new TacheRetardDTO(t.id(), t.titre(), t.duree(),
                        t.finPrevue(), t.finReelle(), t.retardJours()))
                .toList();

        return new SanteDTO(r.couleur(), r.retardCumulePourcent(), r.sommeRetards(), r.sommeDurees(),
                r.risquesFortsOuverts(), aujourdhui, details);
    }
}
