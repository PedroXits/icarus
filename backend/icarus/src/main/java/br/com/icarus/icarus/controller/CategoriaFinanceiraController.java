
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.CategoriaFinanceiraRequest;
import br.com.icarus.icarus.dto.response.CategoriaFinanceiraResponse;
import br.com.icarus.icarus.service.CategoriaFinanceiraService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/categorias-financeiras")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class CategoriaFinanceiraController {

    private final CategoriaFinanceiraService categoriaService;

    public CategoriaFinanceiraController(
            CategoriaFinanceiraService categoriaService
    ) {
        this.categoriaService = categoriaService;
    }

    // CADASTRAR

    @PostMapping
    public ResponseEntity<CategoriaFinanceiraResponse> cadastrar(
            @Valid @RequestBody CategoriaFinanceiraRequest request
    ) {

        CategoriaFinanceiraResponse response =
                categoriaService.cadastrar(request);

        URI location = URI.create(
                "/api/categorias-financeiras/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<CategoriaFinanceiraResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                categoriaService.buscarPorId(id)
        );
    }

    // LISTAR OU PESQUISAR

    @GetMapping
    public ResponseEntity<List<CategoriaFinanceiraResponse>> listar(
            @RequestParam(required = false) String nome
    ) {

        return ResponseEntity.ok(
                categoriaService.listar(nome)
        );
    }

    // ATUALIZAR

    @PutMapping("/{id}")
    public ResponseEntity<CategoriaFinanceiraResponse> atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody CategoriaFinanceiraRequest request
    ) {

        return ResponseEntity.ok(
                categoriaService.atualizar(id, request)
        );
    }

    // DESATIVAR

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/desativar")
    public ResponseEntity<CategoriaFinanceiraResponse> desativar(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                categoriaService.desativar(id)
        );
    }

    // REATIVAR

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/reativar")
    public ResponseEntity<CategoriaFinanceiraResponse> reativar(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                categoriaService.reativar(id)
        );
    }
}
