
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.LoginRequest;
import br.com.icarus.icarus.dto.response.LoginResponse;
import br.com.icarus.icarus.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final long duracaoMinutos;

    public AuthController(
            AuthService authService,
            @Value("${icarus.jwt.access-token-minutes}")
            long duracaoMinutos
    ) {
        this.authService = authService;
        this.duracaoMinutos = duracaoMinutos;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {

        String token = authService.login(
                request.email(),
                request.senha()
        );

        return responderComToken(token);
    }

    @PostMapping("/renovar")
    public ResponseEntity<LoginResponse> renovar(
            @org.springframework.security.core.annotation.AuthenticationPrincipal
            org.springframework.security.oauth2.jwt.Jwt jwt
    ) {
        if (jwt.getExpiresAt() == null || !jwt.getExpiresAt().isAfter(java.time.Instant.now())) {
            return ResponseEntity.status(401).build();
        }
        return responderComToken(authService.emitirParaContaAtiva(jwt.getSubject()));
    }

    private ResponseEntity<LoginResponse> responderComToken(String token) {
        LoginResponse response = new LoginResponse(
                token,
                "Bearer",
                duracaoMinutos * 60
        );

        return ResponseEntity.ok(response);
    }
}
