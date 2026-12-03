
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.response.DashboardFinanceiroResponse;
import br.com.icarus.icarus.service.DashboardFinanceiroService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/dashboard/financeiro")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class DashboardFinanceiroController {

    private final DashboardFinanceiroService dashboardService;

    public DashboardFinanceiroController(
            DashboardFinanceiroService dashboardService
    ) {
        this.dashboardService = dashboardService;
    }

    // CONSULTAR INDICADORES FINANCEIROS

    @GetMapping
    public ResponseEntity<DashboardFinanceiroResponse> consultar(

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate inicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fim
    ) {

        DashboardFinanceiroResponse response =
                dashboardService.consultar(inicio, fim);

        return ResponseEntity.ok(response);
    }
}
