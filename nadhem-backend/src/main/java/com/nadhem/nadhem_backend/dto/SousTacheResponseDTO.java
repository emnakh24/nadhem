package com.nadhem.nadhem_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SousTacheResponseDTO {
    private Long id;
    private String contenu;
    private boolean estFaite;
    private int ordre;
    private Long cardId;
}