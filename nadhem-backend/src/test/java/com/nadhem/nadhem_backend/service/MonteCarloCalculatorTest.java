package com.nadhem.nadhem_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.nadhem.nadhem_backend.service.MonteCarloCalculator.Resultat;
import com.nadhem.nadhem_backend.service.MonteCarloCalculator.TacheIncertaine;

class MonteCarloCalculatorTest {

    private final MonteCarloCalculator mc = new MonteCarloCalculator(new PlanningCalculator());
    private final LocalDate debut = LocalDate.of(2026, 11, 30);   // un lundi
    private final LocalDate echeance = LocalDate.of(2026, 12, 7); // A (4 j) puis B (2 j) = fin le 7 déc.

    private List<TacheIncertaine> projet(int probableA) {
        return List.of(
                new TacheIncertaine(1L, "A", 2, probableA, 8, Set.of()),
                new TacheIncertaine(2L, "B", 1, 2, 3, Set.of(1L)),
                new TacheIncertaine(3L, "C", 2, 3, 5, Set.of()));
    }

    @Test
    void dureesFixes_resultatDeterministe() {
        List<TacheIncertaine> fixe = List.of(
                new TacheIncertaine(1L, "A", 4, 4, 4, Set.of()),
                new TacheIncertaine(2L, "B", 2, 2, 2, Set.of(1L)));
        Resultat r = mc.simuler(fixe, debut, echeance, 100, 1L);
        assertEquals(echeance, r.finMin());
        assertEquals(echeance, r.finMax());
        assertEquals(100.0, r.probabiliteAvantEcheance());
        assertEquals(0.0, mc.simuler(fixe, debut, echeance.minusDays(1), 100, 1L).probabiliteAvantEcheance());
    }

    @Test
    void percentilesOrdonnes_etHistogrammeComplet() {
        Resultat r = mc.simuler(projet(4), debut, echeance, 2000, 42L);
        assertTrue(!r.fin50().isAfter(r.fin80()) && !r.fin80().isAfter(r.fin90()));
        assertTrue(!r.finMin().isAfter(r.fin50()) && !r.fin90().isAfter(r.finMax()));
        assertEquals(2000, r.distribution().stream().mapToInt(MonteCarloCalculator.Barre::nombre).sum());
    }

    @Test
    void memeGraine_memeResultat() {
        Resultat a = mc.simuler(projet(4), debut, echeance, 500, 7L);
        Resultat b = mc.simuler(projet(4), debut, echeance, 500, 7L);
        assertEquals(a.probabiliteAvantEcheance(), b.probabiliteAvantEcheance());
        assertEquals(a.fin80(), b.fin80());
    }

    @Test
    void reduireUneTacheCritique_naBaissePasLaProbabilite() {
        Resultat avant = mc.simuler(projet(4), debut, echeance, 2000, 42L);
        Resultat apres = mc.simuler(projet(3), debut, echeance, 2000, 42L);
        assertTrue(apres.probabiliteAvantEcheance() >= avant.probabiliteAvantEcheance());
    }

    @Test
    void tacheSurLeCheminCritique_estPlusSensible() {
        Resultat r = mc.simuler(projet(4), debut, echeance, 1000, 42L);
        double critA = r.tachesSensibles().stream().filter(t -> t.id() == 1L).findFirst().get().criticitePourcent();
        double critC = r.tachesSensibles().stream().filter(t -> t.id() == 3L).findFirst().get().criticitePourcent();
        assertTrue(critA > critC);
    }

    @Test
    void sansEcheance_probabiliteVide() {
        assertNull(mc.simuler(projet(4), debut, null, 100, 1L).probabiliteAvantEcheance());
    }

    @Test
    void tirageTriangulaire_respecteLesBornes() {
        assertEquals(2, MonteCarloCalculator.tirerDuree(0.0, 2, 4, 8));
        assertEquals(8, MonteCarloCalculator.tirerDuree(0.999999, 2, 4, 8));
        assertEquals(3, MonteCarloCalculator.tirerDuree(0.3, 3, 3, 3));
    }

    @Test
    void redimensionner_gardeLaProportion() {
        // 2-4-8 passe à 4 jours probables (x1) -> inchangé ; à 2 jours (x0,5) -> 1-2-4
        assertEquals(List.of(2, 4, 8), enListe(MonteCarloCalculator.redimensionner(2, 4, 8, 4)));
        assertEquals(List.of(1, 2, 4), enListe(MonteCarloCalculator.redimensionner(2, 4, 8, 2)));
        // 2-4-8 passe à 8 jours (x2) -> 4-8-16
        assertEquals(List.of(4, 8, 16), enListe(MonteCarloCalculator.redimensionner(2, 4, 8, 8)));
    }

    @Test
    void redimensionner_resteCoherent() {
        for (int nouvelle = 1; nouvelle <= 30; nouvelle++) {
            int[] d = MonteCarloCalculator.redimensionner(1, 3, 9, nouvelle);
            assertTrue(d[0] >= 1 && d[0] <= d[1] && d[1] <= d[2], "durée " + nouvelle);
        }
    }

    private static List<Integer> enListe(int[] t) {
        return List.of(t[0], t[1], t[2]);
    }

    @Test
    void cycle_refuse() {
        List<TacheIncertaine> cycle = List.of(
                new TacheIncertaine(1L, "A", 1, 1, 1, Set.of(2L)),
                new TacheIncertaine(2L, "B", 1, 1, 1, Set.of(1L)));
        assertThrows(IllegalStateException.class, () -> mc.simuler(cycle, debut, echeance, 10, 1L));
    }
}
