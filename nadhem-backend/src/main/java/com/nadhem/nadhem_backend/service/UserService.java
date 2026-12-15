package com.nadhem.nadhem_backend.service;

import java.util.List;
import java.util.UUID;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.nadhem.nadhem_backend.dto.UserResponseDTO;
import com.nadhem.nadhem_backend.entity.User;
import com.nadhem.nadhem_backend.exception.RessourceNotFoundException;
import com.nadhem.nadhem_backend.exception.UserAlreadyExistsException;
import com.nadhem.nadhem_backend.repository.UsersRepository;

@Service
public class UserService {

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    //---------------------------------------------
    // Méthode utilitaire de conversion User -> DTO
    private UserResponseDTO toDTO(User user) {
        return new UserResponseDTO(
                user.getId(),
                user.getNom(),
                user.getEmail(),
                user.getDateCreation()
        );
    }
    //---------------------------------------------
    // Récupère l'entité User complète (usage interne uniquement)
    public User getUserEntityById(Long id) {
        return usersRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("user non trouvé avec l'id : " + id));
    }
    //---------------------------------------------
    // Récupère l'entité User complète par email (usage interne, ex: login)
    public User getUserEntityByEmail(String email) {
        return usersRepository.findByEmail(email)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé avec l'email : " + email));
    }

    //---------------------------------------------
    public List<UserResponseDTO> getAllUsers() {
        return usersRepository.findAll()
                .stream()
                .map(this::toDTO)
                .toList();
    }
    //---------------------------------------------
    public UserResponseDTO getUserByEmail(String email) {
        return toDTO(getUserEntityByEmail(email));
    }
    //---------------------------------------------
    public UserResponseDTO getUserById(Long id) {
        return toDTO(getUserEntityById(id));
    }
    //-----------------------------------------------
    public UserResponseDTO updateUser(User u, Long id) {
        User et = getUserEntityById(id);
        et.setNom(u.getNom());
        et.setEmail(u.getEmail());
        User updated = usersRepository.save(et);
        return toDTO(updated);
    }

    //-----------------------------------------------
    public void updatePassword(Long id, String newPassword) {
        User user = getUserEntityById(id);
        user.setPassword(passwordEncoder.encode(newPassword));
        usersRepository.save(user);
    }
    //-----------------------------------------------
	public UserResponseDTO createUser(User user) {
	
	    // 1. Normaliser l'adresse e-mail
	    String email = user.getEmail().trim().toLowerCase(Locale.ROOT);
	    user.setEmail(email);
	
	    // 2. Vérifier si l'adresse existe déjà dans notre base
	    if (usersRepository.existsByEmail(email)) {
	        throw new UserAlreadyExistsException(
	            "Un compte avec cette adresse e-mail existe déjà."
	        );
	    }
	
	    // 3. Crypter le mot de passe
	    user.setPassword(passwordEncoder.encode(user.getPassword()));
	
	    // 4. Le compte n'est pas encore vérifié
	    user.setEmailVerifie(false);
	
	    // 5. Générer un token unique
	    user.setTokenVerification(UUID.randomUUID().toString());
	
	    // 6. Enregistrer l'utilisateur dans SQL Server
	    User saved = usersRepository.save(user);
	
	    // 7. Envoyer le lien à l'adresse personnelle de cet utilisateur
	    emailService.envoyerEmailVerification(
	        saved.getEmail(),
	        saved.getTokenVerification()
	    );
	
	    return toDTO(saved);
	}

    //-----------------------------------------------
    public void verifierEmail(String token) {
        User user = usersRepository.findByTokenVerification(token)
                .orElseThrow(() -> new RessourceNotFoundException("Token de vérification invalide"));
        user.setEmailVerifie(true);
        user.setTokenVerification(null);
        usersRepository.save(user);
    }
    //--------------------------------------------------------------
    public void deleteUser(Long id) {
        User user = getUserEntityById(id);
        usersRepository.delete(user);
    }
    //----------------------------------------------------
}