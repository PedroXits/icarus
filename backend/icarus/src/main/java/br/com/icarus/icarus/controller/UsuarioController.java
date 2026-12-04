
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.UsuarioRequest;
import br.com.icarus.icarus.dto.response.UsuarioResponse;
import br.com.icarus.icarus.service.UsuarioService;
import br.com.icarus.icarus.dto.request.UsuarioAtualizacaoRequest;
import org.springframework.security.core.Authentication;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@PreAuthorize("hasRole('ADMIN')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    // CADASTRAR USUARIO

    @PostMapping
    public ResponseEntity<UsuarioResponse> cadastrar(
            @Valid @RequestBody UsuarioRequest request
    ) {
        UsuarioResponse response = usuarioService.cadastrar(request);

        URI location = URI.create(
                "/api/usuarios/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR USUARIO POR ID

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponse> buscarPorId(
            @PathVariable Integer id
    ) {
        return ResponseEntity.ok(
                usuarioService.buscarPorId(id)
        );
    }

    // BUSCAR USUARIO POR EMAIL

    @GetMapping("/email")
    public ResponseEntity<UsuarioResponse> buscarPorEmail(
            @RequestParam String email
    ) {
        return ResponseEntity.ok(
                usuarioService.buscarPorEmail(email)
        );
    }

    // BUSCAR USUARIOS POR NOME

    @GetMapping("/nome")
    public ResponseEntity<List<UsuarioResponse>> buscarPorNome(
            @RequestParam String nome
    ) {
        return ResponseEntity.ok(
                usuarioService.buscarPorNome(nome)
        );
    }

    @GetMapping
    public List<UsuarioResponse> listarTodos() {
        return usuarioService.listarTodos();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Integer id, Authentication authentication) {
        usuarioService.excluir(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    // LISTAR USUARIOS ATIVOS

    @GetMapping("/ativos")
    public ResponseEntity<List<UsuarioResponse>> listarAtivos() {
        return ResponseEntity.ok(
                usuarioService.listarAtivos()
        );
    }

    // DESATIVAR USUARIO

    @PatchMapping("/{id}/desativar")
    public ResponseEntity<UsuarioResponse> desativar(
            @PathVariable Integer id
    ) {
        return ResponseEntity.ok(
                usuarioService.desativar(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody UsuarioAtualizacaoRequest request,
            Authentication authentication
    ) {

        usuarioService.atualizar(
                id,
                request,
                authentication.getName()
        );

        return ResponseEntity.noContent().build();
    }

    // REATIVAR USUÁRIO

    @PatchMapping("/{id}/reativar")
    public ResponseEntity<UsuarioResponse> reativar(
            @PathVariable Integer id
    ) {

        UsuarioResponse response =
                usuarioService.reativar(id);

        return ResponseEntity.ok(response);
    }

}
