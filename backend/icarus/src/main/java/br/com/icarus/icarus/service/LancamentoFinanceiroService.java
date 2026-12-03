
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.CancelarLancamentoRequest;
import br.com.icarus.icarus.dto.request.LancamentoFinanceiroRequest;
import br.com.icarus.icarus.dto.response.LancamentoFinanceiroResponse;

import br.com.icarus.icarus.entity.CategoriaFinanceira;
import br.com.icarus.icarus.entity.Contratacao;
import br.com.icarus.icarus.entity.LancamentoFinanceiro;
import br.com.icarus.icarus.entity.Usuario;

import br.com.icarus.icarus.enums.StatusContratacao;
import br.com.icarus.icarus.enums.TipoMovimentoCategoria;
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import br.com.icarus.icarus.repository.CategoriaFinanceiraRepository;
import br.com.icarus.icarus.repository.ContratacaoRepository;
import br.com.icarus.icarus.repository.LancamentoFinanceiroRepository;
import br.com.icarus.icarus.repository.UsuarioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class LancamentoFinanceiroService {

    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final CategoriaFinanceiraRepository categoriaRepository;
    private final ContratacaoRepository contratacaoRepository;
    private final UsuarioRepository usuarioRepository;

    public LancamentoFinanceiroService(
            LancamentoFinanceiroRepository lancamentoRepository,
            CategoriaFinanceiraRepository categoriaRepository,
            ContratacaoRepository contratacaoRepository,
            UsuarioRepository usuarioRepository
    ) {
        this.lancamentoRepository = lancamentoRepository;
        this.categoriaRepository = categoriaRepository;
        this.contratacaoRepository = contratacaoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    // CADASTRAR LANCAMENTO

    @Transactional
    public LancamentoFinanceiroResponse cadastrar(
            LancamentoFinanceiroRequest request,
            String emailLogado
    ) {

        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(emailLogado)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuário não encontrado"
                ));

        if (!usuario.isAtivo()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Usuário inativo"
            );
        }

        LancamentoFinanceiro lancamento =
                new LancamentoFinanceiro();

        preencherDados(lancamento, request);

        lancamento.setUsuario(usuario);

        LancamentoFinanceiro salvo =
                lancamentoRepository.save(lancamento);

        return converterParaResponse(salvo);
    }

    // BUSCAR POR ID

    @Transactional(readOnly = true)
    public LancamentoFinanceiroResponse buscarPorId(Integer id) {

        return converterParaResponse(
                buscarEntidadePorId(id)
        );
    }

    // LISTAR LANCAMENTOS

    @Transactional(readOnly = true)
    public List<LancamentoFinanceiroResponse> listar(
            LocalDate inicio,
            LocalDate fim,
            TipoMovimentoFinanceiro tipo
    ) {

        if ((inicio == null) != (fim == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe o início e o fim do período"
            );
        }

        if (inicio != null && inicio.isAfter(fim)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O início não pode ser posterior ao fim"
            );
        }

        List<LancamentoFinanceiro> lancamentos;

        if (inicio != null) {
            lancamentos = lancamentoRepository
                    .findByDataPrevistaBetweenOrderByDataPrevistaDescIdDesc(
                            inicio, fim
                    );
        } else {
            lancamentos = lancamentoRepository
                    .findAllByOrderByDataPrevistaDescIdDesc();
        }

        return lancamentos.stream()
                .filter(l -> tipo == null
                        || l.getTipoMovimento() == tipo)
                .map(this::converterParaResponse)
                .toList();
    }

    // ATUALIZAR LANCAMENTO

    @Transactional
    public LancamentoFinanceiroResponse atualizar(
            Integer id,
            LancamentoFinanceiroRequest request
    ) {

        LancamentoFinanceiro lancamento =
                buscarEntidadePorIdComBloqueio(id);

        verificarSePodeModificar(lancamento);

        preencherDados(lancamento, request);

        LancamentoFinanceiro atualizado =
                lancamentoRepository.save(lancamento);

        return converterParaResponse(atualizado);
    }

    // CANCELAR LANCAMENTO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public LancamentoFinanceiroResponse cancelar(
            Integer id,
            CancelarLancamentoRequest request
    ) {

        LancamentoFinanceiro lancamento =
                buscarEntidadePorIdComBloqueio(id);

        if (lancamento.getCanceladoEm() != null) {
            return converterParaResponse(lancamento);
        }

        verificarSePodeModificar(lancamento);

        lancamento.setCanceladoEm(Instant.now());
        lancamento.setMotivoCancelamento(
                request.motivo().trim()
        );

        LancamentoFinanceiro atualizado =
                lancamentoRepository.save(lancamento);

        return converterParaResponse(atualizado);
    }

    // VALIDACOES

    private void verificarSePodeModificar(
            LancamentoFinanceiro lancamento
    ) {

        if (lancamento.getCanceladoEm() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Lançamento já cancelado"
            );
        }

        if (lancamento.getParcelamentoId() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Lançamentos parcelados devem ser gerenciados pelo parcelamento"
            );
        }

        if (lancamentoRepository.contarPagamentosVinculados(
                lancamento.getId()
        ) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Lançamento com pagamentos não pode ser alterado ou cancelado"
            );
        }
    }

    private void preencherDados(
            LancamentoFinanceiro lancamento,
            LancamentoFinanceiroRequest request
    ) {

        CategoriaFinanceira categoria = categoriaRepository
                .findById(request.categoriaId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Categoria financeira não encontrada"
                ));

        if (!categoria.isAtivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A categoria financeira está inativa"
            );
        }

        TipoMovimentoCategoria tipoCategoria =
                categoria.getTipoMovimento();

        if (tipoCategoria != TipoMovimentoCategoria.ambas
                && !tipoCategoria.name().equals(
                request.tipoMovimento().name()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A categoria não permite esse tipo de movimento"
            );
        }

        Contratacao contratacao = null;

        if (request.contratacaoId() != null) {

            contratacao = contratacaoRepository
                    .findById(request.contratacaoId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Contratação não encontrada"
                    ));

            if (contratacao.getStatus()
                    == StatusContratacao.cancelada) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Não é permitido vincular uma contratação cancelada"
                );
            }
        }

        lancamento.setContratacao(contratacao);
        lancamento.setCategoria(categoria);

        lancamento.setTipoMovimento(
                request.tipoMovimento()
        );

        lancamento.setDataPrevista(
                request.dataPrevista()
        );

        lancamento.setOrigemDestino(
                normalizarOpcional(request.origemDestino())
        );

        lancamento.setValorPrevisto(
                request.valorPrevisto()
        );

        lancamento.setDescricao(
                normalizarOpcional(request.descricao())
        );
    }

    // METODOS AUXILIARES

    private LancamentoFinanceiro buscarEntidadePorId(
            Integer id
    ) {

        return lancamentoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Lançamento não encontrado"
                ));
    }

    private String normalizarOpcional(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    private LancamentoFinanceiroResponse converterParaResponse(
            LancamentoFinanceiro lancamento
    ) {

        return new LancamentoFinanceiroResponse(
                lancamento.getId(),
                lancamento.getContratacao() != null
                        ? lancamento.getContratacao().getId()
                        : null,
                lancamento.getParcelamentoId(),
                lancamento.getCategoria().getId(),
                lancamento.getUsuario().getId(),
                lancamento.getTipoMovimento(),
                lancamento.getDataPrevista(),
                lancamento.getOrigemDestino(),
                lancamento.getValorPrevisto(),
                lancamento.getNumeroParcela(),
                lancamento.getDescricao(),
                lancamento.getCanceladoEm(),
                lancamento.getMotivoCancelamento(),
                lancamento.getCriadoEm(),
                lancamento.getAtualizadoEm()
        );
    }

    private LancamentoFinanceiro buscarEntidadePorIdComBloqueio(
            Integer id
    ) {

        return lancamentoRepository
                .buscarPorIdComBloqueio(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Lançamento não encontrado"
                ));
    }

}
