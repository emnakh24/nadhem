package com.nadhem.nadhem_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.nadhem.nadhem_backend.dto.NoteRequest;
import com.nadhem.nadhem_backend.dto.NoteResponseDTO;
import com.nadhem.nadhem_backend.security.UserPrincipal;
import com.nadhem.nadhem_backend.service.NoteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

	@Autowired
	private NoteService noteService;
	//---------------------------------------------------------
	@GetMapping("/{id}")
	public NoteResponseDTO getNoteById(@PathVariable Long id,
	                                   @AuthenticationPrincipal UserPrincipal principal) {
		return noteService.getNoteDTO(principal.getUser().getId(), id);
	}
	//---------------------------------------------------------
	@GetMapping("/workspace/{workspaceId}")
	public List<NoteResponseDTO> getNotesByWorkspace(@PathVariable Long workspaceId,
	                                                 @AuthenticationPrincipal UserPrincipal principal) {
		return noteService.getNotesByWorkspace(principal.getUser().getId(), workspaceId);
	}
	//---------------------------------------------------------
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public NoteResponseDTO createNote(@Valid @RequestBody NoteRequest request,
	                                  @RequestParam Long workspaceId,
	                                  @AuthenticationPrincipal UserPrincipal principal) {
		return noteService.createNote(principal.getUser().getId(), workspaceId, request);
	}
	//---------------------------------------------------------
	@PutMapping("/{id}")
	public NoteResponseDTO updateNote(@PathVariable Long id,
	                                  @Valid @RequestBody NoteRequest request,
	                                  @AuthenticationPrincipal UserPrincipal principal) {
		return noteService.updateNote(principal.getUser().getId(), id, request);
	}
	//---------------------------------------------------------
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteNote(@PathVariable Long id,
	                       @AuthenticationPrincipal UserPrincipal principal) {
		noteService.deleteNote(principal.getUser().getId(), id);
	}
}