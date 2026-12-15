package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Note;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.entity.Workspace;

public interface NoteRepository extends JpaRepository<Note, Long> {
	List<Note>findByWorkspace(Workspace workspace);
	List<Note> findByAuteur(User auteur);

}
