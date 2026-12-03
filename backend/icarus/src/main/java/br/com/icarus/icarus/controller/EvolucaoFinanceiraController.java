
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.response.EvolucaoMensalResponse;
import br.com.icarus.icarus.service.EvolucaoFinanceiraService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/dashboard/financeiro")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class EvolucaoFinanceiraController {

    private final EvolucaoFinanceiraService evolucaoService;

    public EvolucaoFinanceiraController(
            EvolucaoFinanceiraService evolucaoService
    ) {
        this.evolucaoService = evolucaoService;
    }

    // CONSULTAR EVOLUCAO MENSAL

    @GetMapping("/evolucao")
    public ResponseEntity<List<EvolucaoMensalResponse>> consultar(

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate inicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fim
    ) {

        return ResponseEntity.ok(
                evolucaoService.consultar(inicio, fim)
        );
    }
}
