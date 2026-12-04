
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.entity.Usuario;
import br.com.icarus.icarus.repository.UsuarioRepository;
import br.com.icarus.icarus.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;

    public AuthService(
            AuthenticationManager authenticationManager,
            UsuarioRepository usuarioRepository,
            JwtService jwtService
    ) {
        this.authenticationManager = authenticationManager;
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
    }

    public String login(String email, String senha) {

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            email.trim(),
                            senha
                    )
            );
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "E-mail ou senha inválidos"
            );
        }

        return emitirParaContaAtiva(email);
    }

    public String emitirParaContaAtiva(String email) {
        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(email.trim())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "E-mail ou senha inválidos"
                ));

        return jwtService.gerarToken(usuario);
    }
}
