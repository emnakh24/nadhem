package com.nadhem.nadhem_backend.service;

import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.MethodeResultatDTO;
import com.nadhem.nadhem_backend.dto.ReponsesMethodeRequest;
import com.nadhem.nadhem_backend.entity.enume.Methode;

/**
 * Assistant de choix de méthode (règle du dossier) : 5 questions, chaque réponse vote
 * AGILE, PLANIFIEE ou MIXTE. 4 votes Agile ou plus : Agile ; 4 votes planifiée ou plus :
 * planifiée (modèle en V si besoins stables et risque élevé) ; sinon hybride.
 * Classe sans dépendance : testable avec JUnit sans Spring.
 */
@Service
public class MethodeRecommandeur {

    private enum Vote { AGILE, PLANIFIEE, MIXTE }

    //---------------------------------------------
    public MethodeResultatDTO recommander(ReponsesMethodeRequest r) {
        return recommander(r.getBesoins(), r.getRisque(), r.getIntegrations(),
                r.getDisponibilite(), r.getPerimetre());
    }

    //---------------------------------------------
    public MethodeResultatDTO recommander(String besoins, String risque, String integrations,
                                          String disponibilite, String perimetre) {
        Vote vBesoins = voteBesoins(besoins);
        Vote vRisque = voteRisque(risque);
        Vote vIntegrations = voteIntegrations(integrations);
        Vote vDisponibilite = voteDisponibilite(disponibilite);
        Vote vPerimetre = votePerimetre(perimetre);

        Vote[] votes = { vBesoins, vRisque, vIntegrations, vDisponibilite, vPerimetre };
        int agile = compter(votes, Vote.AGILE);
        int planifiee = compter(votes, Vote.PLANIFIEE);
        int mixte = compter(votes, Vote.MIXTE);

        Methode methode;
        String raison;
        if (agile >= 4) {
            methode = Methode.AGILE;
            raison = "Au moins 4 réponses sur 5 favorisent l'approche Agile.";
        } else if (planifiee >= 4) {
            if ("STABLES".equals(besoins) && "ELEVE".equals(risque)) {
                methode = Methode.MODELE_EN_V;
                raison = "Au moins 4 réponses sur 5 favorisent une approche planifiée, avec des besoins "
                        + "stables et un risque élevé : le modèle en V est recommandé.";
            } else {
                methode = Methode.PLANIFIEE;
                raison = "Au moins 4 réponses sur 5 favorisent une approche planifiée.";
            }
        } else {
            methode = Methode.HYBRIDE;
            raison = "Les réponses se partagent entre approches : une méthode hybride est recommandée "
                    + "(planification initiale puis réalisation par incréments).";
        }

        String justification = raison + " Votes : Agile " + agile + ", planifiée " + planifiee
                + ", mixte " + mixte + ".";
        return new MethodeResultatDTO(methode, justification, agile, planifiee, mixte);
    }

    //---------------------------------------------
    private int compter(Vote[] votes, Vote cible) {
        int n = 0;
        for (Vote v : votes) if (v == cible) n++;
        return n;
    }

    private Vote voteBesoins(String r) {
        return switch (r == null ? "" : r) {
            case "EVOLUTIFS" -> Vote.AGILE;
            case "STABLES" -> Vote.PLANIFIEE;
            case "PLUTOT_STABLES" -> Vote.MIXTE;
            default -> throw invalide("besoins", r);
        };
    }

    private Vote voteRisque(String r) {
        return switch (r == null ? "" : r) {
            case "FAIBLE" -> Vote.AGILE;
            case "ELEVE" -> Vote.PLANIFIEE;
            case "MOYEN" -> Vote.MIXTE;
            default -> throw invalide("risque", r);
        };
    }

    private Vote voteIntegrations(String r) {
        return switch (r == null ? "" : r) {
            case "PEU" -> Vote.AGILE;
            case "PLUSIEURS_COMPLEXES" -> Vote.PLANIFIEE;
            default -> throw invalide("integrations", r);
        };
    }

    private Vote voteDisponibilite(String r) {
        return switch (r == null ? "" : r) {
            case "CONTINUE" -> Vote.AGILE;
            case "FIN_SEULEMENT" -> Vote.PLANIFIEE;
            case "PONCTUELLE" -> Vote.MIXTE;
            default -> throw invalide("disponibilite", r);
        };
    }

    private Vote votePerimetre(String r) {
        return switch (r == null ? "" : r) {
            case "FLEXIBLE" -> Vote.AGILE;
            case "FIXE" -> Vote.PLANIFIEE;
            default -> throw invalide("perimetre", r);
        };
    }

    private IllegalStateException invalide(String champ, String valeur) {
        return new IllegalStateException("Réponse invalide pour " + champ + " : " + valeur);
    }
}
