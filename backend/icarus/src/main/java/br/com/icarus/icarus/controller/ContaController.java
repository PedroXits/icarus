
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.AlterarSenhaRequest;
import br.com.icarus.icarus.service.UsuarioService;
import br.com.icarus.icarus.dto.response.UsuarioResponse;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conta")
public class ContaController {

    private final UsuarioService usuarioService;

    public ContaController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public UsuarioResponse consultarMinhaConta() {
        return usuarioService.minhaConta();
    }

    // ALTERAR A PRÓPRIA SENHA

    @PutMapping("/senha")
    public ResponseEntity<Void> alterarSenha(
            @Valid @RequestBody AlterarSenhaRequest request,
            Authentication authentication
    ) {

        usuarioService.alterarMinhaSenha(
                authentication.getName(),
                request
        );

        return ResponseEntity.noContent().build();
    }
}
