package com.nadhem.nadhem_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.nadhem.nadhem_backend.dto.RisqueIdeeDTO;

class GeminiFormatTest {

    @Test
    void corps_contientInstructionEtTexte() {
        Map<String, Object> corps = GeminiFormat.construireCorps("Sois bref", "Bonjour");
        assertTrue(corps.containsKey("system_instruction"));
        assertTrue(corps.containsKey("contents"));
        assertTrue(corps.toString().contains("Sois bref"));
        assertTrue(corps.toString().contains("Bonjour"));
    }

    @Test
    void reponse_normale_estExtraite() {
        Map<String, Object> reponse = Map.of("candidates", List.of(
                Map.of("content", Map.of("parts", List.of(Map.of("text", "Note : 4/5 ")))))
        );
        assertEquals("Note : 4/5", GeminiFormat.extraireTexte(reponse));
    }

    @Test
    void plusieursParties_sontRecollees() {
        Map<String, Object> reponse = Map.of("candidates", List.of(
                Map.of("content", Map.of("parts", List.of(Map.of("text", "Bonjour "), Map.of("text", "tout le monde"))))));
        assertEquals("Bonjour tout le monde", GeminiFormat.extraireTexte(reponse));
    }

    @Test
    void reponseVideOuBloquee_donneNull() {
        assertNull(GeminiFormat.extraireTexte(null));
        assertNull(GeminiFormat.extraireTexte(Map.of()));
        assertNull(GeminiFormat.extraireTexte(Map.of("candidates", List.of())));
        assertNull(GeminiFormat.extraireTexte(Map.of("promptFeedback", Map.of("blockReason", "SAFETY"))));
        assertNull(GeminiFormat.extraireTexte(Map.of("candidates", List.of(Map.of("finishReason", "SAFETY")))));
    }

    @Test
    void parserRisques_litLesLignesValides() {
        String texte = "ÉVÉNEMENT | CAUSE | EFFET | PROBABILITÉ | IMPACT | PRÉVENTION | PLAN DE SECOURS\n"
                + "1. API indisponible | Serveur instable | Démo impossible | 2 | 3 | Copie locale | Données simulées\n"
                + "- Dérive du périmètre | Demandes | Retard | 3 | 2 | Figer | Reporter\n"
                + "ligne hors format\n"
                + "Perte de données | Pas de sauvegarde | Perte | 1 | impact 9 | Git | Restaurer | ";
        List<RisqueIdeeDTO> idees = GeminiFormat.parserRisques(texte);
        assertEquals(3, idees.size());
        assertEquals("API indisponible", idees.get(0).evenement());
        assertEquals(2, idees.get(0).probabilite());
        assertEquals(3, idees.get(0).impact());
        assertEquals("Dérive du périmètre", idees.get(1).evenement());
        assertEquals(3, idees.get(2).impact()); // 9 est ramené à 3
    }

    @Test
    void parserRisques_limiteEtTolere() {
        assertTrue(GeminiFormat.parserRisques(null).isEmpty());
        assertTrue(GeminiFormat.parserRisques("du texte libre").isEmpty());
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 10; i++) sb.append("R").append(i).append(" | c | e | 2 | 2 | p | s\n");
        assertEquals(6, GeminiFormat.parserRisques(sb.toString()).size());
    }
}
