package com.nadhem.nadhem_backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.nadhem.nadhem_backend.dto.RisqueIdeeDTO;

/**
 * Format des échanges avec l'API Gemini (REST generateContent). Classe sans Spring, testable avec JUnit.
 *
 * Requête : { "system_instruction": {"parts": [{"text": ...}]}, "contents": [{"parts": [{"text": ...}]}] }
 * Réponse : { "candidates": [ { "content": { "parts": [ { "text": ... } ] } } ] }
 */
public final class GeminiFormat {

    private static final int NB_IDEES_MAX = 6;

    private GeminiFormat() {
    }

    public static Map<String, Object> construireCorps(String instruction, String texte) {
        return Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", instruction))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", texte)))));
    }

    /** Le texte de la réponse, ou null si l'IA n'a rien renvoyé (réponse bloquée ou vide). */
    public static String extraireTexte(Object reponse) {
        if (!(reponse instanceof Map<?, ?> racine)) return null;
        if (!(racine.get("candidates") instanceof List<?> candidats) || candidats.isEmpty()) return null;
        if (!(candidats.get(0) instanceof Map<?, ?> premier)) return null;
        if (!(premier.get("content") instanceof Map<?, ?> contenu)) return null;
        if (!(contenu.get("parts") instanceof List<?> parties)) return null;

        StringBuilder sb = new StringBuilder();
        for (Object p : parties) {
            if (p instanceof Map<?, ?> partie && partie.get("text") instanceof String t) sb.append(t);
        }
        String texte = sb.toString().trim();
        return texte.isEmpty() ? null : texte;
    }

    /**
     * Lit les idées de risques renvoyées par l'IA, une par ligne, au format :
     * ÉVÉNEMENT | CAUSE | EFFET | PROBABILITÉ | IMPACT | PRÉVENTION | PLAN DE SECOURS
     * Tolérant : ignore les lignes qui ne respectent pas le format, les puces et les numéros de début de ligne.
     */
    public static List<RisqueIdeeDTO> parserRisques(String texte) {
        List<RisqueIdeeDTO> idees = new ArrayList<>();
        if (texte == null) return idees;

        for (String ligne : texte.split("\\R")) {
            String propre = ligne.trim().replaceFirst("^(?:[-*•]|\\d+[.)])\\s*", "");
            if (propre.isEmpty()) continue;

            String[] champs = propre.split("[|｜]", -1);
            if (champs.length < 7) continue;

            String evenement = tronquer(champs[0], 500);
            // Ligne d'en-tête recopiée par l'IA : on l'ignore.
            if (evenement.isEmpty() || evenement.toUpperCase().startsWith("ÉVÉNEMENT") || evenement.toUpperCase().startsWith("EVENEMENT")) continue;

            idees.add(new RisqueIdeeDTO(
                    evenement,
                    tronquer(champs[1], 500),
                    tronquer(champs[2], 500),
                    echelle(champs[3]),
                    echelle(champs[4]),
                    tronquer(champs[5], 1000),
                    tronquer(champs[6], 1000)));
            if (idees.size() >= NB_IDEES_MAX) break;
        }
        return idees;
    }

    // Premier chiffre trouvé, ramené entre 1 et 3 ; 2 (moyen) si l'IA n'a pas donné de chiffre.
    private static int echelle(String brut) {
        for (char c : brut.toCharArray()) {
            if (Character.isDigit(c)) return Math.max(1, Math.min(3, c - '0'));
        }
        return 2;
    }

    private static String tronquer(String s, int max) {
        String t = s.trim();
        return t.length() <= max ? t : t.substring(0, max);
    }
}
