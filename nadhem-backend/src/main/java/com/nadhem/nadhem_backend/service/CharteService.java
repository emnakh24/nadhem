package com.nadhem.nadhem_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.CharteRequest;
import com.nadhem.nadhem_backend.dto.CharteResponseDTO;
import com.nadhem.nadhem_backend.dto.MethodeResultatDTO;
import com.nadhem.nadhem_backend.dto.ReponsesMethodeRequest;
import com.nadhem.nadhem_backend.dto.SmartResultatDTO;
import com.nadhem.nadhem_backend.entity.Charte;
import com.nadhem.nadhem_backend.entity.ReponsesMethode;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.CharteRepository;

@Service
public class CharteService {

    @Autowired
    private CharteRepository charteRepository;

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private AccessControlService accessControlService;

    @Autowired
    private SmartVerificateur smartVerificateur;

    @Autowired
    private MethodeRecommandeur methodeRecommandeur;

    //---------------------------------------------
    // La vérification SMART est calculée à chaque lecture (décision D4) : jamais stockée.
    public CharteResponseDTO toDTO(Charte c) {
        ReponsesMethode r = c.getReponses();
        ReponsesMethodeRequest reponses = r == null ? null
                : new ReponsesMethodeRequest(r.getBesoins(), r.getRisque(), r.getIntegrations(),
                        r.getDisponibilite(), r.getPerimetre());

        SmartResultatDTO smart = smartVerificateur.verifier(
                c.getObjectif(), c.getIndicateurs(), c.getRessources(), c.getContraintes(), c.getEcheance());

        return new CharteResponseDTO(c.getId(), c.getWorkspace().getId(), c.getProbleme(),
                c.getPerimetreInclus(), c.getPerimetreExclus(), c.getObjectif(), c.getIndicateurs(),
                c.getRessources(), c.getContraintes(), c.getDateDebut(), c.getEcheance(),
                c.getMethodeRecommandee(), c.getJustificationMethode(), reponses, smart, c.getDateMaj());
    }

    //---------------------------------------------
    public CharteResponseDTO getCharte(Long acteurId, Long workspaceId) {
        accessControlService.requireMember(workspaceId, acteurId);

        Charte charte = charteRepository.findByWorkspaceId(workspaceId)
                .orElseGet(() -> chargerOuCreer(workspaceId));

        charte = charteRepository.save(charte);

        return toDTO(charte);
    }

    //---------------------------------------------
    // Crée la charte si elle n'existe pas, sinon la met à jour (une charte par espace).
    public CharteResponseDTO enregistrerCharte(Long acteurId, Long workspaceId, CharteRequest request) {
        accessControlService.requireWriter(workspaceId, acteurId);

        if (request.getDateDebut() != null && request.getEcheance() != null
                && request.getEcheance().isBefore(request.getDateDebut())) {
            throw new IllegalStateException("L'échéance doit être postérieure à la date de début");
        }

        Charte charte = chargerOuCreer(workspaceId);
        charte.setProbleme(request.getProbleme());
        charte.setPerimetreInclus(request.getPerimetreInclus());
        charte.setPerimetreExclus(request.getPerimetreExclus());
        charte.setObjectif(request.getObjectif());
        charte.setIndicateurs(request.getIndicateurs());
        charte.setRessources(request.getRessources());
        charte.setContraintes(request.getContraintes());
        charte.setDateDebut(request.getDateDebut());
        charte.setEcheance(request.getEcheance());
        return toDTO(charteRepository.save(charte));
    }

    //---------------------------------------------
    // Vérification sans enregistrement (aperçu pendant la saisie). Aide non bloquante.
    public SmartResultatDTO verifierSmart(CharteRequest request) {
        return smartVerificateur.verifier(request.getObjectif(), request.getIndicateurs(),
                request.getRessources(), request.getContraintes(), request.getEcheance());
    }

    //---------------------------------------------
    public MethodeResultatDTO choisirMethode(Long acteurId, Long workspaceId, ReponsesMethodeRequest request) {
        accessControlService.requireWriter(workspaceId, acteurId);

        MethodeResultatDTO resultat = methodeRecommandeur.recommander(request);

        Charte charte = chargerOuCreer(workspaceId);
        charte.setReponses(new ReponsesMethode(request.getBesoins(), request.getRisque(),
                request.getIntegrations(), request.getDisponibilite(), request.getPerimetre()));
        charte.setMethodeRecommandee(resultat.methode());
        charte.setJustificationMethode(resultat.justification());
        charteRepository.save(charte);
        return resultat;
    }

    //---------------------------------------------
    private Charte chargerOuCreer(Long workspaceId) {
        return charteRepository.findByWorkspaceId(workspaceId).orElseGet(() -> {
            Charte nouvelle = new Charte();
            nouvelle.setWorkspace(workspaceService.getWorkspaceById(workspaceId));
            return nouvelle;
        });
    }
}
