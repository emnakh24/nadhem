package com.nadhem.nadhem_backend.dto;

import java.time.LocalDate;

import com.nadhem.nadhem_backend.entity.enume.Priorite;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CardResponseDTO {
    private Long id;
    private String titre;
    private String description;
    private LocalDate dateEcheance;
    private Priorite priorite;
    private int ordre;
    private LocalDate createdAt;
    private Long colonneId;
    private Long assigneAId;
    private Long creerParId;
}