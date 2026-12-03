
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.PagamentoRequest;
import br.com.icarus.icarus.dto.response.PagamentoResponse;

import br.com.icarus.icarus.entity.CategoriaFinanceira;
import br.com.icarus.icarus.entity.LancamentoFinanceiro;
import br.com.icarus.icarus.entity.Pagamento;
import br.com.icarus.icarus.entity.Usuario;

import br.com.icarus.icarus.enums.TipoMovimentoCategoria;
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import br.com.icarus.icarus.repository.CategoriaFinanceiraRepository;
import br.com.icarus.icarus.repository.LancamentoFinanceiroRepository;
import br.com.icarus.icarus.repository.PagamentoRepository;
import br.com.icarus.icarus.repository.UsuarioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.time.ZoneId;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class PagamentoService {

    private final PagamentoRepository pagamentoRepository;
    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final CategoriaFinanceiraRepository categoriaRepository;
    private final UsuarioRepository usuarioRepository;

    public PagamentoService(
            PagamentoRepository pagamentoRepository,
            LancamentoFinanceiroRepository lancamentoRepository,
            CategoriaFinanceiraRepository categoriaRepository,
            UsuarioRepository usuarioRepository
    ) {
        this.pagamentoRepository = pagamentoRepository;
        this.lancamentoRepository = lancamentoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    // REGISTRAR PAGAMENTO OU RECEBIMENTO

    @Transactional
    public PagamentoResponse registrar(
            PagamentoRequest request,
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

        if (request.dataPagamento().isAfter(
                LocalDate.now(ZoneId.of("America/Sao_Paulo"))
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A data do pagamento não pode ser futura"
            );
        }

        Pagamento pagamento = new Pagamento();
        pagamento.setUsuario(usuario);

        // REGISTRO VINCULADO A UM LANCAMENTO

        if (request.lancamentoId() != null) {

            if (request.categoriaId() != null
                    || request.tipoMovimento() != null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Pagamento vinculado não deve informar categoria ou tipo"
                );
            }

            LancamentoFinanceiro lancamento =
                    lancamentoRepository
                            .buscarPorIdComBloqueio(
                                    request.lancamentoId()
                            )
                            .orElseThrow(() ->
                                    new ResponseStatusException(
                                            HttpStatus.NOT_FOUND,
                                            "Lançamento não encontrado"
                                    )
                            );

            if (lancamento.getCanceladoEm() != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Não é permitido pagar um lançamento cancelado"
                );
            }

            BigDecimal totalPago =
                    pagamentoRepository.somarPorLancamento(
                            lancamento.getId()
                    );

            if (totalPago == null) {
                totalPago = BigDecimal.ZERO;
            }

            BigDecimal saldoPendente =
                    lancamento.getValorPrevisto()
                            .subtract(totalPago);

            if (request.valor().compareTo(saldoPendente) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "O valor informado ultrapassa o saldo pendente"
                );
            }

            pagamento.setLancamento(lancamento);

        } else {

            // REGISTRO DIRETO, SEM LANCAMENTO

            if (request.categoriaId() == null
                    || request.tipoMovimento() == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Informe a categoria e o tipo do pagamento direto"
                );
            }

            CategoriaFinanceira categoria =
                    categoriaRepository
                            .findById(request.categoriaId())
                            .orElseThrow(() ->
                                    new ResponseStatusException(
                                            HttpStatus.NOT_FOUND,
                                            "Categoria financeira não encontrada"
                                    )
                            );

            if (!categoria.isAtivo()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Categoria financeira inativa"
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
                        "Categoria incompatível com o tipo de movimento"
                );
            }

            pagamento.setCategoria(categoria);
            pagamento.setTipoMovimento(
                    request.tipoMovimento()
            );
        }

        // INFORMACOES COMUNS AOS DOIS TIPOS

        pagamento.setValor(request.valor());

        pagamento.setDataPagamento(
                request.dataPagamento()
        );

        pagamento.setMeioPagamento(
                normalizarOpcional(request.meioPagamento())
        );

        pagamento.setOrigemDestino(
                normalizarOpcional(request.origemDestino())
        );

        pagamento.setDescricao(
                normalizarOpcional(request.descricao())
        );

        pagamento.setObservacoes(
                normalizarOpcional(request.observacoes())
        );

        Pagamento salvo =
                pagamentoRepository.saveAndFlush(pagamento);

        return converterParaResponse(salvo);
    }

    // BUSCAR POR ID

    @Transactional(readOnly = true)
    public PagamentoResponse buscarPorId(Integer id) {

        Pagamento pagamento = pagamentoRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Pagamento não encontrado"
                ));

        return converterParaResponse(pagamento);
    }

    // LISTAR OU FILTRAR POR PERIODO

    @Transactional(readOnly = true)
    public List<PagamentoResponse> listar(
            LocalDate inicio,
            LocalDate fim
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
                    "A data inicial não pode ser posterior à final"
            );
        }

        List<Pagamento> pagamentos;

        if (inicio == null) {

            pagamentos = pagamentoRepository
                    .findAllByOrderByDataPagamentoDescIdDesc();

        } else {

            pagamentos = pagamentoRepository
                    .findByDataPagamentoBetweenOrderByDataPagamentoDescIdDesc(
                            inicio,
                            fim
                    );
        }

        return pagamentos.stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // LISTAR PAGAMENTOS DE UM LANCAMENTO

    @Transactional(readOnly = true)
    public List<PagamentoResponse> listarPorLancamento(
            Integer lancamentoId
    ) {

        if (!lancamentoRepository.existsById(lancamentoId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Lançamento não encontrado"
            );
        }

        return pagamentoRepository
                .findByLancamento_IdOrderByDataPagamentoAscIdAsc(
                        lancamentoId
                )
                .stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // METODOS AUXILIARES

    private String normalizarOpcional(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    private PagamentoResponse converterParaResponse(
            Pagamento pagamento
    ) {

        LancamentoFinanceiro lancamento =
                pagamento.getLancamento();

        Integer categoriaId;

        TipoMovimentoFinanceiro tipoMovimento;

        if (lancamento != null) {

            categoriaId = lancamento.getCategoria().getId();

            tipoMovimento = lancamento.getTipoMovimento();

        } else {

            categoriaId = pagamento.getCategoria().getId();

            tipoMovimento = pagamento.getTipoMovimento();
        }

        return new PagamentoResponse(
                pagamento.getId(),
                lancamento != null ? lancamento.getId() : null,
                categoriaId,
                pagamento.getUsuario().getId(),
                tipoMovimento,
                pagamento.getValor(),
                pagamento.getDataPagamento(),
                pagamento.getMeioPagamento(),
                pagamento.getOrigemDestino(),
                pagamento.getDescricao(),
                pagamento.getObservacoes(),
                pagamento.getCriadoEm()
        );
    }
}
