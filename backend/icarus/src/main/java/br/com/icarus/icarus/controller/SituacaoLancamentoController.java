
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.response.SituacaoLancamentoResponse;
import br.com.icarus.icarus.service.SituacaoLancamentoService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/lancamentos")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class SituacaoLancamentoController {

    private final SituacaoLancamentoService situacaoService;

    public SituacaoLancamentoController(
            SituacaoLancamentoService situacaoService
    ) {
        this.situacaoService = situacaoService;
    }

    // CONSULTAR SITUACAO POR ID

    @GetMapping("/{id}/situacao")
    public ResponseEntity<SituacaoLancamentoResponse>
    buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                situacaoService.buscarPorId(id)
        );
    }

    // LISTAR SITUACOES POR PERIODO

    @GetMapping("/situacoes")
    public ResponseEntity<List<SituacaoLancamentoResponse>>
    listar(

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate inicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fim
    ) {

        return ResponseEntity.ok(
                situacaoService.listar(inicio, fim)
        );
    }
}
