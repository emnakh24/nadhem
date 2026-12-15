package com.nadhem.nadhem_backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nadhem.nadhem_backend.dto.JalonResponseDTO;
import com.nadhem.nadhem_backend.dto.SmartResultatDTO;
import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO;
import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO.CharteSynthese;
import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO.ColonneSynthese;
import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO.JalonsSynthese;
import com.nadhem.nadhem_backend.dto.SyntheseEnseignantDTO.RisquesSynthese;
import com.nadhem.nadhem_backend.dto.WorkspaceResponseDTO;
import com.nadhem.nadhem_backend.entity.Colonne;
import com.nadhem.nadhem_backend.entity.Risque;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.entity.enume.StatutJalon;
import com.nadhem.nadhem_backend.entity.enume.StatutRisque;
import com.nadhem.nadhem_backend.repository.CardRepository;
import com.nadhem.nadhem_backend.repository.CharteRepository;
import com.nadhem.nadhem_backend.repository.ColonneRepository;
import com.nadhem.nadhem_backend.repository.RisqueRepository;
import com.nadhem.nadhem_backend.repository.WorkspaceMembreRepository;

/**
 * Espace enseignant : synthèse en lecture seule. Aucune méthode d'écriture ici.
 * Dépend de T7 (CharteRepository, JalonService, SmartVerificateur) et de T8 (Risque).
 */
@Service
public class SyntheseEnseignantService {

	// Même règle que le registre des risques : score = probabilité × impact, « fort » à partir de 6.
	private static final int SEUIL_RISQUE_FORT = 6;

	@Autowired
	private WorkspaceService workspaceService;

	@Autowired
	private WorkspaceMembreRepository workspaceMembreRepository;

	@Autowired
	private CharteRepository charteRepository;

	@Autowired
	private JalonService jalonService;

	@Autowired
	private RisqueRepository risqueRepository;

	@Autowired
	private ColonneRepository colonneRepository;

	@Autowired
	private CardRepository cardRepository;

	@Autowired
	private AccessControlService accessControlService;

	@Autowired
	private SmartVerificateur smartVerificateur;

	//---------------------------------------------
	// Les espaces où la personne connectée a le rôle ENSEIGNANT.
	@Transactional(readOnly = true)
	public List<WorkspaceResponseDTO> getEspacesEnseignant(Long acteurId) {
		return workspaceService.getMesWorkspaces(acteurId).stream()
				.filter(w -> w.getRole() == Role.ENSEIGNANT)
				.toList();
	}

	//---------------------------------------------
	// Lecture : tout membre de l'espace (l'accès est vérifié avant toute lecture de données).
	@Transactional(readOnly = true)
	public SyntheseEnseignantDTO getSynthese(Long acteurId, Long workspaceId) {
		accessControlService.requireMember(workspaceId, acteurId);

		Workspace workspace = workspaceService.getWorkspaceById(workspaceId);
		int nombreMembres = workspaceMembreRepository.findByWorkspace(workspace).size();

		return new SyntheseEnseignantDTO(
				workspace.getId(),
				workspace.getNom(),
				nombreMembres,
				syntheseCharte(workspaceId),
				syntheseJalons(acteurId, workspaceId),
				syntheseRisques(workspaceId),
				syntheseColonnes(workspace));
	}

	//---------------------------------------------
	private CharteSynthese syntheseCharte(Long workspaceId) {
		return charteRepository.findByWorkspaceId(workspaceId)
				.map(c -> {
					SmartResultatDTO smart = smartVerificateur.verifier(c.getObjectif(),
							c.getIndicateurs(), c.getRessources(), c.getContraintes(), c.getEcheance());
					return new CharteSynthese(c.getObjectif(), c.getEcheance(), c.getMethodeRecommandee(),
							smart.score(), smart.conforme());
				})
				.orElse(null);
	}

	//---------------------------------------------
	// Réutilise JalonService : le statut (ATTEINT, EN_RETARD, A_VENIR) est déjà calculé par la règle de T7.
	// JalonResponseDTO est un record : ses accesseurs sont nom(), dateCible(), statut() (pas de "get").
	private JalonsSynthese syntheseJalons(Long acteurId, Long workspaceId) {
		List<JalonResponseDTO> jalons = jalonService.getJalonsByWorkspace(acteurId, workspaceId);

		int atteints = compter(jalons, StatutJalon.ATTEINT);
		int enRetard = compter(jalons, StatutJalon.EN_RETARD);
		int aVenir = compter(jalons, StatutJalon.A_VENIR);

		JalonResponseDTO prochain = jalons.stream()
				.filter(j -> j.statut() == StatutJalon.A_VENIR)
				.min(Comparator.comparing(JalonResponseDTO::dateCible))
				.orElse(null);

		return new JalonsSynthese(jalons.size(), atteints, enRetard, aVenir,
				prochain == null ? null : prochain.nom(),
				prochain == null ? null : prochain.dateCible());
	}

	private int compter(List<JalonResponseDTO> jalons, StatutJalon statut) {
		return (int) jalons.stream().filter(j -> j.statut() == statut).count();
	}

	//---------------------------------------------
	private RisquesSynthese syntheseRisques(Long workspaceId) {
		List<Risque> risques = risqueRepository.findByWorkspaceId(workspaceId);

		int ouverts = (int) risques.stream().filter(r -> r.getStatut() == StatutRisque.OUVERT).count();
		int fortsOuverts = (int) risques.stream()
				.filter(r -> r.getStatut() == StatutRisque.OUVERT)
				.filter(r -> r.getProbabilite() * r.getImpact() >= SEUIL_RISQUE_FORT)
				.count();

		return new RisquesSynthese(risques.size(), ouverts, fortsOuverts);
	}

	//---------------------------------------------
	private List<ColonneSynthese> syntheseColonnes(Workspace workspace) {
		return colonneRepository.findByWorkspace(workspace).stream()
				.sorted(Comparator.comparingInt(Colonne::getOrdre))
				.map(c -> new ColonneSynthese(c.getTitre(), cardRepository.findByColumn(c).size()))
				.toList();
	}
}