package com.nadhem.nadhem_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.nadhem.nadhem_backend.service.LevierCalculator.Levier;
import com.nadhem.nadhem_backend.service.LevierCalculator.Resultat;
import com.nadhem.nadhem_backend.service.MonteCarloCalculator.TacheIncertaine;

class LevierCalculatorTest {

    private final LevierCalculator calc = new LevierCalculator(new MonteCarloCalculator(new PlanningCalculator()));
    private final LocalDate debut = LocalDate.of(2027, 2, 1);
    private final LocalDate echeance = LocalDate.of(2027, 3, 5);

    // Le projet d'exemple : chemin critique 1-2-5-7-8-10, la rédaction du rapport (9) a beaucoup de marge.
    private List<TacheIncertaine> projet() {
        return List.of(
                new TacheIncertaine(1L, "Cadrage", 2, 3, 5, Set.of()),
                new TacheIncertaine(2L, "Maquettes", 2, 4, 8, Set.of(1L)),
                new TacheIncertaine(3L, "Modele", 2, 3, 5, Set.of(1L)),
                new TacheIncertaine(4L, "API", 4, 6, 12, Set.of(3L)),
                new TacheIncertaine(5L, "React", 4, 6, 10, Set.of(2L)),
                new TacheIncertaine(6L, "Auth", 2, 3, 6, Set.of(3L)),
                new TacheIncertaine(7L, "Integration", 2, 4, 8, Set.of(4L, 5L, 6L)),
                new TacheIncertaine(8L, "Tests", 2, 3, 6, Set.of(7L)),
                new TacheIncertaine(9L, "Rapport", 3, 5, 8, Set.of(1L)),
                new TacheIncertaine(10L, "Soutenance", 1, 2, 3, Set.of(8L, 9L)));
    }

    private Levier levier(Resultat r, String titre) {
        return r.leviers().stream().filter(l -> l.titre().equals(titre)).findFirst().orElse(null);
    }

    @Test
    void meilleurLevier_estUneTacheToujoursCritique() {
        Resultat r = calc.calculer(projet(), Set.of(), debut, echeance, 1000, 12345L);
        assertFalse(r.leviers().isEmpty());
        Levier meilleur = r.leviers().get(0);
        assertEquals(100.0, meilleur.criticitePourcent());
        assertTrue(meilleur.score() > 10);
    }

    @Test
    void tacheAvecMarge_neSortPasCommeLevier() {
        Resultat r = calc.calculer(projet(), Set.of(), debut, echeance, 1000, 12345L);
        assertTrue(levier(r, "Rapport") == null);
        assertTrue(r.sansEffet().contains("Rapport"));
    }

    @Test
    void reduireDeuxJoursAideAuMoinsAutantQueUnJour() {
        Resultat r = calc.calculer(projet(), Set.of(), debut, echeance, 1000, 12345L);
        Levier tests = levier(r, "Tests");
        assertNotNull(tests);
        double gain1 = tests.options().get(0).gainPoints();
        double gain2 = tests.options().get(1).gainPoints();
        assertTrue(gain2 >= gain1);
    }

    @Test
    void tacheTerminee_nestJamaisProposee() {
        Resultat r = calc.calculer(projet(), Set.of(1L), debut, echeance, 1000, 12345L);
        assertTrue(levier(r, "Cadrage") == null);
        assertFalse(r.sansEffet().contains("Cadrage"));
    }

    @Test
    void dureesFixes_aucunLevier() {
        List<TacheIncertaine> fixe = List.of(
                new TacheIncertaine(1L, "A", 3, 3, 3, Set.of()),
                new TacheIncertaine(2L, "B", 2, 2, 2, Set.of(1L)));
        Resultat r = calc.calculer(fixe, Set.of(), debut, LocalDate.of(2027, 2, 5), 200, 1L);
        assertTrue(r.leviers().isEmpty());
    }

    @Test
    void memeGraine_memeResultat() {
        Resultat a = calc.calculer(projet(), Set.of(), debut, echeance, 500, 7L);
        Resultat b = calc.calculer(projet(), Set.of(), debut, echeance, 500, 7L);
        assertEquals(a.leviers().get(0).titre(), b.leviers().get(0).titre());
        assertEquals(a.leviers().get(0).score(), b.leviers().get(0).score());
    }

    @Test
    void sansEcheance_leGainSeMesureEnJours() {
        Resultat r = calc.calculer(projet(), Set.of(), debut, null, 500, 12345L);
        assertFalse(r.leviers().isEmpty());
        assertTrue(r.leviers().get(0).options().get(0).gainPoints() == null);
        assertTrue(r.leviers().get(0).score() >= 1);
    }

    @Test
    void tacheDeUnJour_neProposeQueLaReductionPossible() {
        // Soutenance (2 jours) : on ne peut pas la raccourcir de 2 jours (durée minimale = 1 jour).
        Resultat r = calc.calculer(projet(), Set.of(), debut, echeance, 1000, 12345L);
        Levier soutenance = levier(r, "Soutenance");
        assertNotNull(soutenance);
        assertEquals(1, soutenance.options().size());
    }
}
