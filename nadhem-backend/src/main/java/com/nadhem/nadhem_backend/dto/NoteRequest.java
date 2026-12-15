package com.nadhem.nadhem_backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class NoteRequest {

    @NotBlank(message = "Le contenu de la note est obligatoire")
    private String contenu;
}