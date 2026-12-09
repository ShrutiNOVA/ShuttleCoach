package com.badminton.backend.controller;

import com.badminton.backend.dto.response.ApiErrorResponse;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiErrorResponse> invalidBody(MethodArgumentNotValidException exception) {
        Map<String, String> details = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                details.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", details);
    }

    @ExceptionHandler({ConstraintViolationException.class, HttpMessageNotReadableException.class,
            IllegalArgumentException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    ResponseEntity<ApiErrorResponse> badRequest(Exception ignored) {
        return response(HttpStatus.BAD_REQUEST, "BAD_REQUEST", "Request is invalid", Map.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ApiErrorResponse> unauthenticated(AuthenticationException ignored) {
        return response(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication is required", Map.of());
    }

    @ExceptionHandler(org.springframework.security.core.userdetails.UsernameNotFoundException.class)
    ResponseEntity<ApiErrorResponse> profileNotFound(
            org.springframework.security.core.userdetails.UsernameNotFoundException ignored) {
        return response(HttpStatus.NOT_FOUND, "NOT_FOUND", "The requested resource was not found", Map.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiErrorResponse> forbidden(AccessDeniedException ignored) {
        return response(HttpStatus.FORBIDDEN, "FORBIDDEN", "The operation is not permitted", Map.of());
    }

    @ExceptionHandler(java.util.NoSuchElementException.class)
    ResponseEntity<ApiErrorResponse> notFound(java.util.NoSuchElementException ignored) {
        return response(HttpStatus.NOT_FOUND, "NOT_FOUND", "The requested resource was not found", Map.of());
    }

    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<ApiErrorResponse> conflict(IllegalStateException ignored) {
        return response(HttpStatus.CONFLICT, "CONFLICT", "The requested operation conflicts with current state", Map.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiErrorResponse> unexpected(Exception ignored) {
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "An unexpected error occurred", Map.of());
    }

    private ResponseEntity<ApiErrorResponse> response(HttpStatus status, String code, String message,
                                                       Map<String, String> details) {
        return ResponseEntity.status(status).body(new ApiErrorResponse(code, message, details));
    }
}
