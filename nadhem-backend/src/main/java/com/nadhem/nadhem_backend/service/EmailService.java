
package com.nadhem.nadhem_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    // Envoi du lien de vérification à chaque nouvel utilisateur
    public void envoyerEmailVerification(String to, String token) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(senderEmail);
        message.setTo(to);
        message.setSubject("Vérifie ton compte Nadhem");

        String lien = frontendUrl + "/verify?token=" + token;

        message.setText(
            "Bonjour,\n\n" +
            "Bienvenue sur Nadhem !\n\n" +
            "Pour activer ton compte, clique sur le lien suivant :\n\n" +
            lien + "\n\n" +
            "Si tu n'es pas à l'origine de cette inscription, ignore ce message.\n\n" +
            "L'équipe Nadhem"
        );

        mailSender.send(message);
    }

    // Envoi d'une invitation à rejoindre un espace
    public void envoyerEmailInvitation(String to, String token, String nomEspace) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(senderEmail);
        message.setTo(to);
        message.setSubject("Invitation à rejoindre l'espace « " + nomEspace + " » sur Nadhem");

        String lien = frontendUrl + "/invitation?token=" + token;

        message.setText(
            "Bonjour,\n\n" +
            "Tu es invité(e) à rejoindre l'espace « " + nomEspace + " » sur Nadhem.\n\n" +
            "Pour consulter ton invitation, clique sur le lien suivant :\n\n" +
            lien + "\n\n" +
            "L'équipe Nadhem"
        );

        mailSender.send(message);
    }
}
