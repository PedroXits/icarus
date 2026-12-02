
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.CategoriaFinanceiraRequest;
import br.com.icarus.icarus.dto.response.CategoriaFinanceiraResponse;
import br.com.icarus.icarus.entity.CategoriaFinanceira;
import br.com.icarus.icarus.repository.CategoriaFinanceiraRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class CategoriaFinanceiraService {

    private final CategoriaFinanceiraRepository categoriaRepository;

    public CategoriaFinanceiraService(
            CategoriaFinanceiraRepository categoriaRepository
    ) {
        this.categoriaRepository = categoriaRepository;
    }

    // CADASTRAR CATEGORIA

    @Transactional
    public CategoriaFinanceiraResponse cadastrar(
            CategoriaFinanceiraRequest request
    ) {

        CategoriaFinanceira categoria = new CategoriaFinanceira();

        preencherDados(categoria, request);
        categoria.setAtivo(true);

        CategoriaFinanceira salva =
                categoriaRepository.save(categoria);

        return converterParaResponse(salva);
    }

    // BUSCAR POR ID

    @Transactional(readOnly = true)
    public CategoriaFinanceiraResponse buscarPorId(Integer id) {

        CategoriaFinanceira categoria = buscarEntidadePorId(id);

        return converterParaResponse(categoria);
    }

    // LISTAR OU PESQUISAR CATEGORIAS ATIVAS

    @Transactional(readOnly = true)
    public List<CategoriaFinanceiraResponse> listar(String nome) {

        List<CategoriaFinanceira> categorias;

        if (nome == null || nome.isBlank()) {

            categorias = categoriaRepository
                    .findByAtivoTrueOrderByNomeAsc();

        } else {

            categorias = categoriaRepository
                    .findByAtivoTrueAndNomeContainingIgnoreCaseOrderByNomeAsc(
                            nome.trim()
                    );
        }

        return categorias.stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // ATUALIZAR CATEGORIA

    @Transactional
    public CategoriaFinanceiraResponse atualizar(
            Integer id,
            CategoriaFinanceiraRequest request
    ) {

        CategoriaFinanceira categoria = buscarEntidadePorId(id);

        if (!categoria.isAtivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Reative a categoria antes de atualizá-la"
            );
        }

        preencherDados(categoria, request);

        CategoriaFinanceira atualizada =
                categoriaRepository.save(categoria);

        return converterParaResponse(atualizada);
    }

    // DESATIVAR CATEGORIA

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public CategoriaFinanceiraResponse desativar(Integer id) {

        CategoriaFinanceira categoria = buscarEntidadePorId(id);

        if (!categoria.isAtivo()) {
            return converterParaResponse(categoria);
        }

        categoria.setAtivo(false);

        CategoriaFinanceira atualizada =
                categoriaRepository.save(categoria);

        return converterParaResponse(atualizada);
    }

    // REATIVAR CATEGORIA

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public CategoriaFinanceiraResponse reativar(Integer id) {

        CategoriaFinanceira categoria = buscarEntidadePorId(id);

        if (categoria.isAtivo()) {
            return converterParaResponse(categoria);
        }

        categoria.setAtivo(true);

        CategoriaFinanceira atualizada =
                categoriaRepository.save(categoria);

        return converterParaResponse(atualizada);
    }

    // METODOS AUXILIARES

    private CategoriaFinanceira buscarEntidadePorId(Integer id) {

        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Categoria financeira não encontrada"
                ));
    }

    private void preencherDados(
            CategoriaFinanceira categoria,
            CategoriaFinanceiraRequest request
    ) {

        categoria.setNome(request.nome().trim());

        categoria.setTipoMovimento(
                request.tipoMovimento()
        );

        categoria.setDescricao(
                normalizarOpcional(request.descricao())
        );
    }

    private String normalizarOpcional(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    private CategoriaFinanceiraResponse converterParaResponse(
            CategoriaFinanceira categoria
    ) {

        return new CategoriaFinanceiraResponse(
                categoria.getId(),
                categoria.getNome(),
                categoria.getTipoMovimento(),
                categoria.getDescricao(),
                categoria.isAtivo()
        );
    }
}
