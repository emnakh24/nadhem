package com.nadhem.nadhem_backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.NoteRequest;
import com.nadhem.nadhem_backend.dto.NoteResponseDTO;
import com.nadhem.nadhem_backend.entity.Note;
import com.nadhem.nadhem_backend.entity.Workspace;
import com.nadhem.nadhem_backend.entity.enume.Role;
import com.nadhem.nadhem_backend.exception.AccesRefuseException;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.repository.NoteRepository;

@Service
public class NoteService {

	@Autowired
	private NoteRepository noteRepository;

	@Autowired
	private WorkspaceService workspaceService;

	@Autowired
	private UserService userService;

	@Autowired
	private AccessControlService accessControlService;

	//---------------------------------------------
	public NoteResponseDTO toDTO(Note n) {
		return new NoteResponseDTO(n.getId(), n.getContenu(), n.getDateModif(),
				n.getAuteur().getId(), n.getAuteur().getNom(), n.getWorkspace().getId());
	}

	//---------------------------------------------
	// Usage interne : sans contrôle d'accès, ne pas appeler depuis un contrôleur.
	public Note getNoteById(Long id) {
		return noteRepository.findById(id)
				.orElseThrow(() -> new RessourceNotFoundException("Note non trouvée avec l'id : " + id));
	}

	//---------------------------------------------
	public NoteResponseDTO getNoteDTO(Long acteurId, Long id) {
		Note note = getNoteById(id);
		accessControlService.requireMember(note.getWorkspace().getId(), acteurId);
		return toDTO(note);
	}

	//---------------------------------------------
	// Lecture : tout membre (l'enseignant peut lire les notes).
	public List<NoteResponseDTO> getNotesByWorkspace(Long acteurId, Long workspaceId) {
		accessControlService.requireMember(workspaceId, acteurId);

		Workspace ws = workspaceService.getWorkspaceById(workspaceId);
		return noteRepository.findByWorkspace(ws).stream()
				.sorted(Comparator.comparing(Note::getDateModif).reversed())
				.map(this::toDTO)
				.toList();
	}

	//---------------------------------------------
	public NoteResponseDTO createNote(Long acteurId, Long workspaceId, NoteRequest request) {
		accessControlService.requireWriter(workspaceId, acteurId);

		Note note = new Note();
		note.setContenu(request.getContenu());
		note.setWorkspace(workspaceService.getWorkspaceById(workspaceId));
		note.setAuteur(userService.getUserEntityById(acteurId));
		return toDTO(noteRepository.save(note));
	}

	//---------------------------------------------
	// Modifier : l'auteur seulement (et jamais l'enseignant).
	public NoteResponseDTO updateNote(Long acteurId, Long id, NoteRequest request) {
		Note note = getNoteById(id);
		Long workspaceId = note.getWorkspace().getId();
		accessControlService.requireWriter(workspaceId, acteurId);

		if (!note.getAuteur().getId().equals(acteurId)) {
			throw new AccesRefuseException("Seul l'auteur peut modifier cette note");
		}
		note.setContenu(request.getContenu());
		return toDTO(noteRepository.save(note));
	}

	//---------------------------------------------
	// Supprimer : l'auteur, ou le responsable de l'espace.
	public void deleteNote(Long acteurId, Long id) {
		Note note = getNoteById(id);
		Long workspaceId = note.getWorkspace().getId();
		accessControlService.requireWriter(workspaceId, acteurId);

		boolean estAuteur = note.getAuteur().getId().equals(acteurId);
		boolean estResponsable = accessControlService.getRole(workspaceId, acteurId) == Role.RESPONSABLE;
		if (!estAuteur && !estResponsable) {
			throw new AccesRefuseException("Seul l'auteur ou le responsable peut supprimer cette note");
		}
		noteRepository.delete(note);
	}
}