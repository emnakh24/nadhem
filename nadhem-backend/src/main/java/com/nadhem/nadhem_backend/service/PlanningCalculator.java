package com.nadhem.nadhem_backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

/**
 * Calcul du planning (règles du dossier) : jours ouvrés du lundi au vendredi, jours fériés ignorés ;
 * fin = début + durée − 1 ; dépendance fin vers début ; calcul vers l'avant puis vers l'arrière ;
 * marge = début au plus tard − début au plus tôt (en jours ouvrés) ; chemin critique = marge nulle ;
 * cycle de dépendances refusé. Classe sans dépendance : testable avec JUnit sans Spring.
 */
@Service
public class PlanningCalculator {

    public record Tache(Long id, int duree, Set<Long> predecesseurs) {
    }

    public record Ligne(Long id, LocalDate debutTot, LocalDate finTot,
                        LocalDate debutTard, LocalDate finTard, int marge, boolean critique) {
    }

    //---------------------------------------------
    public Map<Long, Ligne> calculer(List<Tache> taches, LocalDate debutProjet) {
        Map<Long, Tache> parId = new LinkedHashMap<>();
        for (Tache t : taches) parId.put(t.id(), t);

        // Dépendances utiles : on ignore celles qui pointent vers une tâche absente du calcul.
        Map<Long, Set<Long>> preds = new HashMap<>();
        Map<Long, Set<Long>> succs = new HashMap<>();
        for (Tache t : taches) {
            preds.put(t.id(), new HashSet<>());
            succs.put(t.id(), new HashSet<>());
        }
        for (Tache t : taches) {
            for (Long p : t.predecesseurs()) {
                if (parId.containsKey(p)) {
                    preds.get(t.id()).add(p);
                    succs.get(p).add(t.id());
                }
            }
        }

        List<Long> ordre = ordreTopologique(preds, succs);   // lance IllegalStateException si cycle

        // Vers l'avant
        LocalDate debut = prochainOuvre(debutProjet);
        Map<Long, LocalDate> es = new HashMap<>();
        Map<Long, LocalDate> ef = new HashMap<>();
        LocalDate finProjet = debut;
        for (Long id : ordre) {
            LocalDate d = debut;
            for (Long p : preds.get(id)) {
                LocalDate apres = plusJoursOuvres(ef.get(p), 1);
                if (apres.isAfter(d)) d = apres;
            }
            es.put(id, d);
            ef.put(id, plusJoursOuvres(d, parId.get(id).duree() - 1));
            if (ef.get(id).isAfter(finProjet)) finProjet = ef.get(id);
        }

        // Vers l'arrière
        Map<Long, LocalDate> ls = new HashMap<>();
        Map<Long, LocalDate> lf = new HashMap<>();
        List<Long> inverse = new ArrayList<>(ordre);
        Collections.reverse(inverse);
        for (Long id : inverse) {
            LocalDate f = finProjet;
            for (Long s : succs.get(id)) {
                LocalDate avant = moinsJoursOuvres(ls.get(s), 1);
                if (avant.isBefore(f)) f = avant;
            }
            lf.put(id, f);
            ls.put(id, moinsJoursOuvres(f, parId.get(id).duree() - 1));
        }

        Map<Long, Ligne> resultat = new LinkedHashMap<>();
        for (Long id : ordre) {
            int marge = joursOuvresEntre(es.get(id), ls.get(id));
            resultat.put(id, new Ligne(id, es.get(id), ef.get(id), ls.get(id), lf.get(id), marge, marge == 0));
        }
        return resultat;
    }

    //---------------------------------------------
    // Vrai si le graphe (tâche -> ses prédécesseurs) contient un cycle ou une auto-dépendance.
    public boolean contientCycle(Map<Long, Set<Long>> predecesseursParTache) {
        Map<Long, Set<Long>> preds = new HashMap<>();
        Map<Long, Set<Long>> succs = new HashMap<>();
        for (Long id : predecesseursParTache.keySet()) {
            preds.put(id, new HashSet<>());
            succs.put(id, new HashSet<>());
        }
        for (Map.Entry<Long, Set<Long>> e : predecesseursParTache.entrySet()) {
            for (Long p : e.getValue()) {
                if (!preds.containsKey(p)) continue;
                preds.get(e.getKey()).add(p);
                succs.get(p).add(e.getKey());
            }
        }
        try {
            ordreTopologique(preds, succs);
            return false;
        } catch (IllegalStateException ex) {
            return true;
        }
    }

    //---------------------------------------------
    private List<Long> ordreTopologique(Map<Long, Set<Long>> preds, Map<Long, Set<Long>> succs) {
        Map<Long, Integer> restants = new HashMap<>();
        Deque<Long> pret = new ArrayDeque<>();
        for (Map.Entry<Long, Set<Long>> e : preds.entrySet()) {
            restants.put(e.getKey(), e.getValue().size());
            if (e.getValue().isEmpty()) pret.add(e.getKey());
        }
        List<Long> ordre = new ArrayList<>();
        while (!pret.isEmpty()) {
            Long id = pret.poll();
            ordre.add(id);
            for (Long s : succs.get(id)) {
                int n = restants.merge(s, -1, Integer::sum);
                if (n == 0) pret.add(s);
            }
        }
        if (ordre.size() != preds.size()) {
            throw new IllegalStateException("Cycle de dépendances refusé");
        }
        return ordre;
    }

    //--------------------------------------------- jours ouvrés (lundi à vendredi)
    static boolean estOuvre(LocalDate d) {
        return d.getDayOfWeek() != DayOfWeek.SATURDAY && d.getDayOfWeek() != DayOfWeek.SUNDAY;
    }

    static LocalDate prochainOuvre(LocalDate d) {
        while (!estOuvre(d)) d = d.plusDays(1);
        return d;
    }

    static LocalDate plusJoursOuvres(LocalDate d, int n) {
        while (n > 0) {
            d = d.plusDays(1);
            if (estOuvre(d)) n--;
        }
        return d;
    }

    static LocalDate moinsJoursOuvres(LocalDate d, int n) {
        while (n > 0) {
            d = d.minusDays(1);
            if (estOuvre(d)) n--;
        }
        return d;
    }

    // Nombre de jours ouvrés à avancer pour aller de a à b (a ≤ b).
    static int joursOuvresEntre(LocalDate a, LocalDate b) {
        int n = 0;
        while (a.isBefore(b)) {
            a = a.plusDays(1);
            if (estOuvre(a)) n++;
        }
        return n;
    }
}
