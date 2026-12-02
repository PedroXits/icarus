
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.ParceiroRequest;
import br.com.icarus.icarus.dto.response.ParceiroResponse;
import br.com.icarus.icarus.entity.Parceiro;
import br.com.icarus.icarus.repository.ParceiroRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ParceiroService {

    private final ParceiroRepository parceiroRepository;

    public ParceiroService(
            ParceiroRepository parceiroRepository
    ) {
        this.parceiroRepository = parceiroRepository;
    }

    // CADASTRAR PARCEIRO

    @Transactional
    public ParceiroResponse cadastrar(ParceiroRequest request) {

        Parceiro parceiro = new Parceiro();

        preencherDados(parceiro, request);
        parceiro.setAtivo(true);

        Parceiro salvo = parceiroRepository.save(parceiro);

        return converterParaResponse(salvo);
    }

    // BUSCAR POR ID

    @Transactional(readOnly = true)
    public ParceiroResponse buscarPorId(Integer id) {

        Parceiro parceiro = buscarEntidadePorId(id);

        return converterParaResponse(parceiro);
    }

    // LISTAR E PESQUISAR PARCEIROS ATIVOS

    @Transactional(readOnly = true)
    public List<ParceiroResponse> listar(String nome) {

        List<Parceiro> parceiros;

        if (nome == null || nome.isBlank()) {

            parceiros = parceiroRepository
                    .findByAtivoTrueOrderByNomeAsc();

        } else {

            parceiros = parceiroRepository
                    .findByAtivoTrueAndNomeContainingIgnoreCaseOrderByNomeAsc(
                            nome.trim()
                    );
        }

        return parceiros.stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // ATUALIZAR PARCEIRO

    @Transactional
    public ParceiroResponse atualizar(
            Integer id,
            ParceiroRequest request
    ) {

        Parceiro parceiro = buscarEntidadePorId(id);

        if (!parceiro.isAtivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Reative o parceiro antes de atualizá-lo"
            );
        }

        preencherDados(parceiro, request);

        Parceiro atualizado = parceiroRepository.save(parceiro);

        return converterParaResponse(atualizado);
    }

    // DESATIVAR PARCEIRO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ParceiroResponse desativar(Integer id) {

        Parceiro parceiro = buscarEntidadePorId(id);

        if (!parceiro.isAtivo()) {
            return converterParaResponse(parceiro);
        }

        parceiro.setAtivo(false);

        Parceiro atualizado = parceiroRepository.save(parceiro);

        return converterParaResponse(atualizado);
    }

    // REATIVAR PARCEIRO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ParceiroResponse reativar(Integer id) {

        Parceiro parceiro = buscarEntidadePorId(id);

        if (parceiro.isAtivo()) {
            return converterParaResponse(parceiro);
        }

        parceiro.setAtivo(true);

        Parceiro atualizado = parceiroRepository.save(parceiro);

        return converterParaResponse(atualizado);
    }

    // MÉTODOS AUXILIARES

    private Parceiro buscarEntidadePorId(Integer id) {

        return parceiroRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Parceiro não encontrado"
                ));
    }

    private void preencherDados(
            Parceiro parceiro,
            ParceiroRequest request
    ) {

        parceiro.setNome(request.nome().trim());

        parceiro.setTelefone(
                normalizarOpcional(request.telefone())
        );

        String email = normalizarOpcional(request.email());

        parceiro.setEmail(
                email == null
                        ? null
                        : email.toLowerCase(Locale.ROOT)
        );

        parceiro.setObservacoes(
                normalizarOpcional(request.observacoes())
        );
    }

    private String normalizarOpcional(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    private ParceiroResponse converterParaResponse(
            Parceiro parceiro
    ) {

        return new ParceiroResponse(
                parceiro.getId(),
                parceiro.getNome(),
                parceiro.getTelefone(),
                parceiro.getEmail(),
                parceiro.getObservacoes(),
                parceiro.isAtivo()
        );
    }
}
