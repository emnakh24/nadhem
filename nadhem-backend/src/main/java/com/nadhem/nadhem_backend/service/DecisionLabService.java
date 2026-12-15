package com.nadhem.nadhem_backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.HashSet;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.DecisionLabRequest;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO.BarreDTO;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO.ScenarioDTO;
import com.nadhem.nadhem_backend.dto.DecisionLabResultatDTO.TacheSensibleDTO;
import com.nadhem.nadhem_backend.dto.LeviersResultatDTO;
import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.Charte;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.CardRepository;
import com.nadhem.nadhem_backend.repository.CharteRepository;
import com.nadhem.nadhem_backend.service.MonteCarloCalculator.TacheIncertaine;

@Service
public class DecisionLabService {

    private static final int NB_SIMULATIONS_PAR_DEFAUT = 1000;

    // Valeurs par défaut quand l'optimiste / le pessimiste n'est pas renseigné : -20 % et +50 %.
    private static final double FACTEUR_OPTIMISTE = 0.8;
    private static final double FACTEUR_PESSIMISTE = 1.5;

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private CharteRepository charteRepository;

    @Autowired
    private AccessControlService accessControlService;

    @Autowired
    private MonteCarloCalculator calculator;

    @Autowired
    private LevierCalculator levierCalculator;

    // Ce qu'il faut charger avant toute analyse : dates de la charte et tâches planifiées.
    private record Contexte(LocalDate debut, LocalDate echeance, List<TacheIncertaine> taches, Set<Long> terminees) {
    }

    //---------------------------------------------
    // Lecture seule : tout membre peut analyser (rien n'est modifié).
    @Transactional(readOnly = true)
    public DecisionLabResultatDTO analyser(Long acteurId, Long workspaceId, DecisionLabRequest request) {
        Contexte ctx = charger(acteurId, workspaceId);
        LocalDate debut = ctx.debut();
        LocalDate echeance = ctx.echeance();
        List<TacheIncertaine> actuelles = ctx.taches();

        int nb = request.getNbSimulations() == null ? NB_SIMULATIONS_PAR_DEFAUT : request.getNbSimulations();
        // La même graine pour les deux scénarios. Elle reste petite pour passer sans perte en JSON.
        long graine = request.getGraine() != null ? request.getGraine() : new Random().nextInt(Integer.MAX_VALUE);

        MonteCarloCalculator.Resultat initial = calculator.simuler(actuelles, debut, echeance, nb, graine);

        ScenarioDTO modifieDto = null;
        Double gainProba = null;
        Integer gainJours = null;
        List<DecisionLabRequest.Modification> modifs = request.getModifications();
        if (modifs != null && !modifs.isEmpty()) {
            List<TacheIncertaine> modifiees = appliquer(actuelles, modifs);
            MonteCarloCalculator.Resultat modifie = calculator.simuler(modifiees, debut, echeance, nb, graine);
            modifieDto = versDto(modifie);

            if (initial.probabiliteAvantEcheance() != null && modifie.probabiliteAvantEcheance() != null) {
                gainProba = Math.round((modifie.probabiliteAvantEcheance() - initial.probabiliteAvantEcheance()) * 10.0) / 10.0;
            }
            gainJours = modifie.fin80().isBefore(initial.fin80())
                    ? PlanningCalculator.joursOuvresEntre(modifie.fin80(), initial.fin80())
                    : -PlanningCalculator.joursOuvresEntre(initial.fin80(), modifie.fin80());
        }

        return new DecisionLabResultatDTO(debut, echeance, nb, versDto(initial), modifieDto, gainProba, gainJours, graine);
    }

    //---------------------------------------------
    // Copilot, mode « Meilleur levier » : lecture seule, tout membre peut le lancer.
    @Transactional(readOnly = true)
    public LeviersResultatDTO analyserLeviers(Long acteurId, Long workspaceId, DecisionLabRequest request) {
        Contexte ctx = charger(acteurId, workspaceId);
        int nb = request.getNbSimulations() == null ? NB_SIMULATIONS_PAR_DEFAUT : request.getNbSimulations();
        long graine = request.getGraine() != null ? request.getGraine() : new Random().nextInt(Integer.MAX_VALUE);

        LevierCalculator.Resultat r = levierCalculator.calculer(ctx.taches(), ctx.terminees(), ctx.debut(), ctx.echeance(), nb, graine);

        List<LeviersResultatDTO.LevierDTO> leviers = r.leviers().stream()
                .map(l -> new LeviersResultatDTO.LevierDTO(l.id(), l.titre(), l.dureeActuelle(), l.criticitePourcent(),
                        l.options().stream()
                                .map(o -> new LeviersResultatDTO.OptionLevierDTO(o.reductionJours(), o.nouvelleDuree(),
                                        o.probabiliteApres(), o.gainPoints(), o.fin80Apres(), o.gainJoursFin80()))
                                .toList()))
                .toList();

        return new LeviersResultatDTO(ctx.debut(), ctx.echeance(), nb, graine,
                r.actuel().probabiliteAvantEcheance(), r.actuel().fin80(), leviers, r.sansEffet(), r.nbDecisionsTestees());
    }

    //---------------------------------------------
    // Charge les dates de la charte et les tâches planifiées (commun à toutes les analyses).
    private Contexte charger(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);

        Charte charte = charteRepository.findByWorkspaceId(workspaceId).orElse(null);
        LocalDate debut = charte == null ? null : charte.getDateDebut();
        if (debut == null) {
            throw new IllegalStateException("Renseigne la date de début du projet dans la charte");
        }

        List<Card> planifiees = cardRepository.findByColumn_Workspace_Id(workspaceId).stream()
                .filter(c -> c.getDuree() != null)
                .toList();
        if (planifiees.isEmpty()) {
            throw new IllegalStateException("Aucune carte planifiée dans cet espace");
        }

        List<TacheIncertaine> taches = new ArrayList<>();
        Set<Long> terminees = new HashSet<>();
        for (Card c : planifiees) {
            taches.add(versTacheIncertaine(c));
            if (c.getDateFinReelle() != null) terminees.add(c.getId());
        }
        return new Contexte(debut, charte.getEcheance(), taches, terminees);
    }

    //---------------------------------------------
    // Une carte -> une tâche avec trois durées cohérentes (optimiste <= probable <= pessimiste).
    private TacheIncertaine versTacheIncertaine(Card c) {
        int probable = c.getDuree();
        int optimiste = c.getDureeOptimiste() != null
                ? c.getDureeOptimiste() : Math.max(1, (int) Math.round(probable * FACTEUR_OPTIMISTE));
        int pessimiste = c.getDureePessimiste() != null
                ? c.getDureePessimiste() : (int) Math.ceil(probable * FACTEUR_PESSIMISTE);
        optimiste = Math.min(optimiste, probable);
        pessimiste = Math.max(pessimiste, probable);

        // Tâche terminée : plus d'incertitude, sa durée est connue.
        if (c.getDateFinReelle() != null) {
            optimiste = probable;
            pessimiste = probable;
        }

        Set<Long> preds = c.getPredecesseurs().stream().map(Card::getId).collect(Collectors.toSet());
        return new TacheIncertaine(c.getId(), c.getTitre(), optimiste, probable, pessimiste, preds);
    }

    //---------------------------------------------
    // Nouvelle durée probable d'une tâche : l'optimiste et le pessimiste gardent la même proportion.
    private List<TacheIncertaine> appliquer(List<TacheIncertaine> taches, List<DecisionLabRequest.Modification> modifs) {
        Map<Long, Integer> nouvelles = new HashMap<>();
        for (DecisionLabRequest.Modification m : modifs) {
            boolean existe = taches.stream().anyMatch(t -> t.id().equals(m.getCardId()));
            if (!existe) {
                throw new RessourceNotFoundException(
                        "Cette carte n'est pas planifiée dans cet espace : " + m.getCardId());
            }
            nouvelles.put(m.getCardId(), m.getNouvelleDuree());
        }

        List<TacheIncertaine> resultat = new ArrayList<>();
        for (TacheIncertaine t : taches) {
            Integer nouvelle = nouvelles.get(t.id());
            if (nouvelle == null) {
                resultat.add(t);
                continue;
            }
            int[] d = MonteCarloCalculator.redimensionner(t.optimiste(), t.probable(), t.pessimiste(), nouvelle);
            resultat.add(new TacheIncertaine(t.id(), t.titre(), d[0], d[1], d[2], t.predecesseurs()));
        }
        return resultat;
    }

    //---------------------------------------------
    private ScenarioDTO versDto(MonteCarloCalculator.Resultat r) {
        List<BarreDTO> barres = r.distribution().stream()
                .map(b -> new BarreDTO(b.date(), b.nombre()))
                .toList();
        List<TacheSensibleDTO> sensibles = r.tachesSensibles().stream()
                .map(t -> new TacheSensibleDTO(t.id(), t.titre(), t.optimiste(), t.probable(), t.pessimiste(),
                        t.criticitePourcent()))
                .toList();
        return new ScenarioDTO(r.finMin(), r.finMax(), r.fin50(), r.fin80(), r.fin90(),
                r.probabiliteAvantEcheance(), barres, sensibles);
    }
}
