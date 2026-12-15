package com.nadhem.nadhem_backend.dto;

// Dit à l'écran si la couche IA est configurée (clé présente) : sinon il cache les boutons « IA ».
public record IaStatutDTO(boolean iaDisponible) {
}
