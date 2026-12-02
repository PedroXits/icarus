
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.CancelarLancamentoRequest;
import br.com.icarus.icarus.dto.request.LancamentoFinanceiroRequest;
import br.com.icarus.icarus.dto.response.LancamentoFinanceiroResponse;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;
import br.com.icarus.icarus.service.LancamentoFinanceiroService;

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
@RequestMapping("/api/lancamentos")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class LancamentoFinanceiroController {

    private final LancamentoFinanceiroService lancamentoService;

    public LancamentoFinanceiroController(
            LancamentoFinanceiroService lancamentoService
    ) {
        this.lancamentoService = lancamentoService;
    }

    // CADASTRAR

    @PostMapping
    public ResponseEntity<LancamentoFinanceiroResponse> cadastrar(
            @Valid @RequestBody LancamentoFinanceiroRequest request,
            Authentication authentication
    ) {

        LancamentoFinanceiroResponse response =
                lancamentoService.cadastrar(
                        request,
                        authentication.getName()
                );

        URI location = URI.create(
                "/api/lancamentos/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<LancamentoFinanceiroResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                lancamentoService.buscarPorId(id)
        );
    }

    // LISTAR E FILTRAR

    @GetMapping
    public ResponseEntity<List<LancamentoFinanceiroResponse>> listar(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate inicio,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fim,

            @RequestParam(required = false)
            TipoMovimentoFinanceiro tipo
    ) {

        return ResponseEntity.ok(
                lancamentoService.listar(inicio, fim, tipo)
        );
    }

    // ATUALIZAR

    @PutMapping("/{id}")
    public ResponseEntity<LancamentoFinanceiroResponse> atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody LancamentoFinanceiroRequest request
    ) {

        return ResponseEntity.ok(
                lancamentoService.atualizar(id, request)
        );
    }

    // CANCELAR

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<LancamentoFinanceiroResponse> cancelar(
            @PathVariable Integer id,
            @Valid @RequestBody CancelarLancamentoRequest request
    ) {

        return ResponseEntity.ok(
                lancamentoService.cancelar(id, request)
        );
    }
}
