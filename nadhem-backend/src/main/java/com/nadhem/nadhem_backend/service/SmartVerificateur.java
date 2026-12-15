package com.nadhem.nadhem_backend.service;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.CritereSmartDTO;
import com.nadhem.nadhem_backend.dto.SmartResultatDTO;

/**
 * Vérification SMART (règle du dossier) : 1 point par critère rempli, 0,5 si partiel, 0 sinon.
 * Conforme = 5 sur 5. Aide non bloquante.
 * Classe sans dépendance : on peut la tester avec JUnit sans démarrer Spring.
 */
@Service
public class SmartVerificateur {

    private static final String MOIS =
            "janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre";

    // Verbes d'action à l'infinitif (sans accents). À compléter avec les verbes de vos exemples.
    private static final Set<String> VERBES_ACTION = Set.of(
            "livrer", "realiser", "developper", "concevoir", "creer", "construire", "mettre",
            "implementer", "deployer", "produire", "atteindre", "reduire", "augmenter",
            "ameliorer", "organiser", "evaluer", "tester", "valider", "elaborer", "mesurer",
            "former", "permettre", "assurer", "fournir", "proposer", "offrir", "lancer",
            "terminer", "finaliser", "installer", "rediger", "preparer", "analyser",
            "planifier", "automatiser", "integrer", "migrer", "documenter");

    // Indices d'une cible (« qui »).
    private static final Pattern QUI = Pattern.compile(
            "\\b(pour\\s+(les|des|nos|mes|tous|toutes|le|la|l'|un|une)|destine\\w*|etudiant\\w*|"
            + "enseignant\\w*|utilisateur\\w*|groupe\\w*|equipe\\w*|client\\w*|membre\\w*|"
            + "eleve\\w*|responsable\\w*)");

    // Dates, durées et années : elles ne comptent pas comme « un nombre » pour le critère Mesurable.
    private static final Pattern DATE = Pattern.compile(
            "\\b\\d{1,2}\\s+(" + MOIS + ")(\\s+\\d{4})?|\\b(" + MOIS + ")\\s+\\d{4}"
            + "|\\b\\d{1,2}/\\d{1,2}(/\\d{2,4})?|\\b\\d{4}-\\d{2}-\\d{2}");
    private static final Pattern DUREE = Pattern.compile(
            "\\b\\d+\\s*(jours?|semaines?|mois|ans?|annees?)\\b");
    private static final Pattern ANNEE = Pattern.compile("\\b20\\d{2}\\b");
    private static final Pattern CHIFFRE = Pattern.compile("\\d");

    //---------------------------------------------
    public SmartResultatDTO verifier(String objectif, String indicateurs, String ressources,
                                     String contraintes, LocalDate echeance) {
        List<CritereSmartDTO> criteres = new ArrayList<>();
        criteres.add(specifique(objectif));
        criteres.add(mesurable(objectif, indicateurs));
        criteres.add(champRempli("Atteignable", ressources,
                "Renseigne les ressources (personnes, heures, outils) disponibles pour atteindre l'objectif."));
        criteres.add(champRempli("Réaliste", contraintes,
                "Renseigne les contraintes (temps, budget, compétences) qui rendent l'objectif réaliste."));
        criteres.add(temporel(objectif, echeance));

        double score = criteres.stream().mapToDouble(CritereSmartDTO::points).sum();
        return new SmartResultatDTO(score, score == 5.0, criteres);
    }

    //---------------------------------------------
    // Spécifique : verbe d'action + quoi + qui (3 vérifications).
    private CritereSmartDTO specifique(String objectif) {
        List<String> mots = mots(objectif);
        boolean verbe = mots.stream().limit(3).anyMatch(VERBES_ACTION::contains);
        boolean quoi = mots.size() >= 5;
        boolean qui = QUI.matcher(normaliser(objectif)).find();

        int ok = (verbe ? 1 : 0) + (quoi ? 1 : 0) + (qui ? 1 : 0);
        double points = ok == 3 ? 1.0 : (ok == 0 ? 0.0 : 0.5);

        List<String> manque = new ArrayList<>();
        if (!verbe) manque.add("un verbe d'action au début (ex. livrer, développer, réduire)");
        if (!quoi) manque.add("ce qu'on produit, décrit en quelques mots");
        if (!qui) manque.add("pour qui (étudiants, enseignant, équipe...)");
        String conseil = manque.isEmpty() ? null : "Il manque : " + String.join(" ; ", manque) + ".";
        return new CritereSmartDTO("Spécifique", points, conseil);
    }

    //---------------------------------------------
    // Mesurable : un nombre dans l'objectif (1) ou seulement dans les indicateurs (0,5).
    private CritereSmartDTO mesurable(String objectif, String indicateurs) {
        double points;
        if (contientNombre(objectif)) points = 1.0;
        else if (contientNombre(indicateurs)) points = 0.5;
        else points = 0.0;

        String conseil = points == 1.0 ? null
                : "Ajoute une cible chiffrée dans l'objectif (ex. « 15 scénarios », « 80 % »).";
        return new CritereSmartDTO("Mesurable", points, conseil);
    }

    //---------------------------------------------
    // Atteignable / Réaliste : champ renseigné (1), très court (0,5), vide (0).
    private CritereSmartDTO champRempli(String nom, String valeur, String conseilSiManque) {
        int nb = mots(valeur).size();
        double points = nb >= 3 ? 1.0 : (nb >= 1 ? 0.5 : 0.0);
        return new CritereSmartDTO(nom, points, points == 1.0 ? null : conseilSiManque);
    }

    //---------------------------------------------
    // Temporel : échéance renseignée ou date dans l'objectif (1), durée ou année seule (0,5), sinon 0.
    private CritereSmartDTO temporel(String objectif, LocalDate echeance) {
        String texte = normaliser(objectif);
        double points;
        if (echeance != null || DATE.matcher(texte).find()) points = 1.0;
        else if (DUREE.matcher(texte).find() || ANNEE.matcher(texte).find()) points = 0.5;
        else points = 0.0;

        String conseil = points == 1.0 ? null
                : "Indique une échéance précise (ex. « avant le 11 décembre 2026 »).";
        return new CritereSmartDTO("Temporel", points, conseil);
    }

    //---------------------------------------------
    private boolean contientNombre(String texte) {
        String t = normaliser(texte);
        t = DATE.matcher(t).replaceAll(" ");
        t = DUREE.matcher(t).replaceAll(" ");
        t = ANNEE.matcher(t).replaceAll(" ");
        return CHIFFRE.matcher(t).find();
    }

    static String normaliser(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.toLowerCase(Locale.ROOT).replace('’', '\'').trim();
    }

    static List<String> mots(String s) {
        return Arrays.stream(normaliser(s).split("[^\\p{L}\\p{N}']+"))
                .filter(m -> !m.isEmpty())
                .toList();
    }
}
