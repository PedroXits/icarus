
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.ParcelamentoRequest;
import br.com.icarus.icarus.dto.response.ParcelamentoResponse;
import br.com.icarus.icarus.service.ParcelamentoService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/parcelamentos")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ParcelamentoController {

    private final ParcelamentoService parcelamentoService;

    public ParcelamentoController(
            ParcelamentoService parcelamentoService
    ) {
        this.parcelamentoService = parcelamentoService;
    }

    // CADASTRAR

    @PostMapping
    public ResponseEntity<ParcelamentoResponse> cadastrar(
            @Valid @RequestBody ParcelamentoRequest request,
            Authentication authentication
    ) {

        ParcelamentoResponse response =
                parcelamentoService.cadastrar(
                        request,
                        authentication.getName()
                );

        URI location = URI.create(
                "/api/parcelamentos/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<ParcelamentoResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                parcelamentoService.buscarPorId(id)
        );
    }

    // LISTAR

    @GetMapping
    public ResponseEntity<List<ParcelamentoResponse>> listar() {

        return ResponseEntity.ok(
                parcelamentoService.listar()
        );
    }
}
