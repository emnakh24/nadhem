package com.nadhem.nadhem_backend.dto;

import java.util.List;

// score sur 5 ; conforme = 5 sur 5. Aide non bloquante : n'empêche jamais d'enregistrer.
public record SmartResultatDTO(double score, boolean conforme, List<CritereSmartDTO> criteres) {
}
