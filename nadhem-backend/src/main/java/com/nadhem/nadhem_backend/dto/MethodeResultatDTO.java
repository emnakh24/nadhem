package com.nadhem.nadhem_backend.dto;

import com.nadhem.nadhem_backend.entity.enume.Methode;

public record MethodeResultatDTO(Methode methode, String justification,
                                 int votesAgile, int votesPlanifiee, int votesMixte) {
}
