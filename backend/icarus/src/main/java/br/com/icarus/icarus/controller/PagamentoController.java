
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.PagamentoRequest;
import br.com.icarus.icarus.dto.response.PagamentoResponse;
import br.com.icarus.icarus.service.PagamentoService;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/pagamentos")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class PagamentoController {

    private final PagamentoService pagamentoService;

    public PagamentoController(
            PagamentoService pagamentoService
    ) {
        this.pagamentoService = pagamentoService;
    }

    // REGISTRAR PAGAMENTO OU RECEBIMENTO

    @PostMapping
    public ResponseEntity<PagamentoResponse> registrar(
            @Valid @RequestBody PagamentoRequest request,
            Authentication authentication
    ) {

        PagamentoResponse response =
                pagamentoService.registrar(
                        request,
                        authentication.getName()
                );

        URI location = URI.create(
                "/api/pagamentos/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<PagamentoResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                pagamentoService.buscarPorId(id)
        );
    }

    // LISTAR OU FILTRAR POR PERIODO

    @GetMapping
    public ResponseEntity<List<PagamentoResponse>> listar(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate inicio,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fim
    ) {

        return ResponseEntity.ok(
                pagamentoService.listar(inicio, fim)
        );
    }

    // CONSULTAR PAGAMENTOS DE UM LANCAMENTO

    @GetMapping("/lancamento/{lancamentoId}")
    public ResponseEntity<List<PagamentoResponse>>
    listarPorLancamento(
            @PathVariable Integer lancamentoId
    ) {

        return ResponseEntity.ok(
                pagamentoService.listarPorLancamento(lancamentoId)
        );
    }
}
