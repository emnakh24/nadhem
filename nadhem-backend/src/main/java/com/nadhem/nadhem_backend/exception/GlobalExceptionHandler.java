package com.nadhem.nadhem_backend.exception;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler(RessourceNotFoundException.class)
	public ResponseEntity<Object> handleNotFound(RessourceNotFoundException ex) {
		return buildResponse(ex.getMessage(), HttpStatus.NOT_FOUND);
	}

	@ExceptionHandler(UserAlreadyExistsException.class)
	public ResponseEntity<Object> handleAlreadyExists(UserAlreadyExistsException ex) {
		return buildResponse(ex.getMessage(), HttpStatus.CONFLICT);
	}

	@ExceptionHandler(AccesRefuseException.class)
	public ResponseEntity<Object> handleAccesRefuse(AccesRefuseException ex) {
		return buildResponse(ex.getMessage(), HttpStatus.FORBIDDEN);
	}
	
	@ExceptionHandler(IllegalStateException.class)
	public ResponseEntity<Object> handleIllegalState(IllegalStateException ex) {
		return buildResponse(ex.getMessage(), HttpStatus.BAD_REQUEST);
	}

	private ResponseEntity<Object> buildResponse(String message, HttpStatus status) {
		Map<String, Object> body = new HashMap<>();
		body.put("timestamp", LocalDateTime.now());
		body.put("status", status.value());
		body.put("message", message);
		return new ResponseEntity<>(body, status);
	}
	
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<Object> handleValidation(MethodArgumentNotValidException ex) {
	    String message = ex.getBindingResult().getFieldErrors().stream()
	            .map(err -> err.getField() + ": " + err.getDefaultMessage())
	            .findFirst()
	            .orElse("Erreur de validation");
	    return buildResponse(message, HttpStatus.BAD_REQUEST);
	}
}