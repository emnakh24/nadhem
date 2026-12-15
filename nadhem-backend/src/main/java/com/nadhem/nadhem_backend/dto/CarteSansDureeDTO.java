package com.nadhem.nadhem_backend.dto;

import java.util.List;

public record CarteSansDureeDTO(Long id, String titre, List<Long> predecesseurIds) {
}
