
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.ParceiroRequest;
import br.com.icarus.icarus.dto.response.ParceiroResponse;
import br.com.icarus.icarus.service.ParceiroService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/parceiros")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ParceiroController {

    private final ParceiroService parceiroService;

    public ParceiroController(ParceiroService parceiroService) {
        this.parceiroService = parceiroService;
    }

    // CADASTRAR

    @PostMapping
    public ResponseEntity<ParceiroResponse> cadastrar(
            @Valid @RequestBody ParceiroRequest request
    ) {

        ParceiroResponse response =
                parceiroService.cadastrar(request);

        URI location = URI.create(
                "/api/parceiros/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<ParceiroResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                parceiroService.buscarPorId(id)
        );
    }

    // LISTAR OU PESQUISAR POR NOME

    @GetMapping
    public ResponseEntity<List<ParceiroResponse>> listar(
            @RequestParam(required = false) String nome
    ) {

        return ResponseEntity.ok(
                parceiroService.listar(nome)
        );
    }

    // ATUALIZAR

    @PutMapping("/{id}")
    public ResponseEntity<ParceiroResponse> atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody ParceiroRequest request
    ) {

        return ResponseEntity.ok(
                parceiroService.atualizar(id, request)
        );
    }

    // DESATIVAR

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/desativar")
    public ResponseEntity<ParceiroResponse> desativar(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                parceiroService.desativar(id)
        );
    }

    // REATIVAR

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/reativar")
    public ResponseEntity<ParceiroResponse> reativar(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                parceiroService.reativar(id)
        );
    }
}
