
package br.com.icarus.icarus.controller;

import br.com.icarus.icarus.dto.request.ContratacaoRequest;
import br.com.icarus.icarus.dto.request.ContratacaoStatusRequest;
import br.com.icarus.icarus.dto.response.ContratacaoResponse;
import br.com.icarus.icarus.enums.StatusContratacao;
import br.com.icarus.icarus.service.ContratacaoService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/contratacoes")
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ContratacaoController {

    private final ContratacaoService contratacaoService;

    public ContratacaoController(
            ContratacaoService contratacaoService
    ) {
        this.contratacaoService = contratacaoService;
    }

    // CADASTRAR

    @PostMapping
    public ResponseEntity<ContratacaoResponse> cadastrar(
            @Valid @RequestBody ContratacaoRequest request
    ) {

        ContratacaoResponse response =
                contratacaoService.cadastrar(request);

        URI location = URI.create(
                "/api/contratacoes/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // BUSCAR POR ID

    @GetMapping("/{id}")
    public ResponseEntity<ContratacaoResponse> buscarPorId(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                contratacaoService.buscarPorId(id)
        );
    }

    // LISTAR OU FILTRAR POR STATUS

    @GetMapping
    public ResponseEntity<List<ContratacaoResponse>> listar(
            @RequestParam(required = false)
            StatusContratacao status
    ) {

        return ResponseEntity.ok(
                contratacaoService.listar(status)
        );
    }

    // ATUALIZAR

    @PutMapping("/{id}")
    public ResponseEntity<ContratacaoResponse> atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody ContratacaoRequest request
    ) {

        return ResponseEntity.ok(
                contratacaoService.atualizar(id, request)
        );
    }

    // ALTERAR STATUS

    @PatchMapping("/{id}/status")
    public ResponseEntity<ContratacaoResponse> alterarStatus(
            @PathVariable Integer id,
            @Valid @RequestBody ContratacaoStatusRequest request
    ) {

        return ResponseEntity.ok(
                contratacaoService.alterarStatus(id, request)
        );
    }
}
