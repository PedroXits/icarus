
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.ParcelamentoRequest;
import br.com.icarus.icarus.dto.response.ParcelaResponse;
import br.com.icarus.icarus.dto.response.ParcelamentoResponse;

import br.com.icarus.icarus.entity.CategoriaFinanceira;
import br.com.icarus.icarus.entity.Contratacao;
import br.com.icarus.icarus.entity.LancamentoFinanceiro;
import br.com.icarus.icarus.entity.Parcelamento;
import br.com.icarus.icarus.entity.Usuario;

import br.com.icarus.icarus.enums.StatusContratacao;
import br.com.icarus.icarus.enums.TipoMovimentoCategoria;

import br.com.icarus.icarus.repository.CategoriaFinanceiraRepository;
import br.com.icarus.icarus.repository.ContratacaoRepository;
import br.com.icarus.icarus.repository.LancamentoFinanceiroRepository;
import br.com.icarus.icarus.repository.ParcelamentoRepository;
import br.com.icarus.icarus.repository.UsuarioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ParcelamentoService {

    private final ParcelamentoRepository parcelamentoRepository;
    private final LancamentoFinanceiroRepository lancamentoRepository;
    private final CategoriaFinanceiraRepository categoriaRepository;
    private final ContratacaoRepository contratacaoRepository;
    private final UsuarioRepository usuarioRepository;

    public ParcelamentoService(
            ParcelamentoRepository parcelamentoRepository,
            LancamentoFinanceiroRepository lancamentoRepository,
            CategoriaFinanceiraRepository categoriaRepository,
            ContratacaoRepository contratacaoRepository,
            UsuarioRepository usuarioRepository
    ) {
        this.parcelamentoRepository = parcelamentoRepository;
        this.lancamentoRepository = lancamentoRepository;
        this.categoriaRepository = categoriaRepository;
        this.contratacaoRepository = contratacaoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    // CADASTRAR PARCELAMENTO E GERAR PARCELAS

    @Transactional
    public ParcelamentoResponse cadastrar(
            ParcelamentoRequest request,
            String emailLogado
    ) {

        // Identifica o usuario autenticado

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

        // Valida a categoria financeira

        CategoriaFinanceira categoria = categoriaRepository
                .findById(request.categoriaId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Categoria financeira não encontrada"
                ));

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

        // Busca a contratacao, quando informada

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
                        "Não é permitido parcelar uma contratação cancelada"
                );
            }
        }

        // Valida se cada parcela tera pelo menos um centavo

        int quantidade = request.quantidadeParcelas();

        long totalCentavos = request.valorTotal()
                .movePointRight(2)
                .longValueExact();

        if (totalCentavos < quantidade) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O valor total é insuficiente para a quantidade de parcelas"
            );
        }

        // Cria o registro principal

        Parcelamento parcelamento = new Parcelamento();

        parcelamento.setContratacao(contratacao);
        parcelamento.setCategoria(categoria);
        parcelamento.setUsuario(usuario);

        parcelamento.setTipoMovimento(
                request.tipoMovimento()
        );

        parcelamento.setOrigemDestino(
                normalizarOpcional(request.origemDestino())
        );

        parcelamento.setDescricao(
                normalizarOpcional(request.descricao())
        );

        parcelamento.setValorTotal(request.valorTotal());
        parcelamento.setQuantidadeParcelas(quantidade);

        parcelamento.setDataPrimeiroVencimento(
                request.dataPrimeiroVencimento()
        );

        Parcelamento salvo =
                parcelamentoRepository.saveAndFlush(parcelamento);

        // Divide o valor total em centavos

        long valorBase = totalCentavos / quantidade;
        long centavosRestantes = totalCentavos % quantidade;

        List<LancamentoFinanceiro> lancamentos =
                new ArrayList<>();

        // Gera cada lancamento financeiro

        for (int numero = 1; numero <= quantidade; numero++) {

            long valorCentavos = valorBase;

            if (numero <= centavosRestantes) {
                valorCentavos++;
            }

            BigDecimal valorParcela =
                    BigDecimal.valueOf(valorCentavos, 2);

            LocalDate vencimento =
                    request.dataPrimeiroVencimento()
                            .plusMonths(numero - 1L);

            LancamentoFinanceiro lancamento =
                    new LancamentoFinanceiro();

            lancamento.setContratacao(contratacao);
            lancamento.setParcelamentoId(salvo.getId());

            lancamento.setCategoria(categoria);
            lancamento.setUsuario(usuario);

            lancamento.setTipoMovimento(
                    request.tipoMovimento()
            );

            lancamento.setOrigemDestino(
                    normalizarOpcional(request.origemDestino())
            );

            lancamento.setDescricao(
                    normalizarOpcional(request.descricao())
            );

            lancamento.setDataPrevista(vencimento);
            lancamento.setValorPrevisto(valorParcela);
            lancamento.setNumeroParcela(numero);

            lancamentos.add(lancamento);
        }

        // Salva todas as parcelas

        lancamentoRepository.saveAll(lancamentos);
        lancamentoRepository.flush();

        return converterParaResponse(salvo);
    }

    // BUSCAR PARCELAMENTO POR ID

    @Transactional(readOnly = true)
    public ParcelamentoResponse buscarPorId(Integer id) {

        Parcelamento parcelamento = parcelamentoRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Parcelamento não encontrado"
                ));

        return converterParaResponse(parcelamento);
    }

    // LISTAR PARCELAMENTOS

    @Transactional(readOnly = true)
    public List<ParcelamentoResponse> listar() {

        return parcelamentoRepository
                .findAllByOrderByIdDesc()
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

    private ParcelamentoResponse converterParaResponse(
            Parcelamento parcelamento
    ) {

        List<ParcelaResponse> parcelas = lancamentoRepository
                .findByParcelamentoIdOrderByNumeroParcelaAsc(
                        parcelamento.getId()
                )
                .stream()
                .map(lancamento -> new ParcelaResponse(
                        lancamento.getId(),
                        lancamento.getNumeroParcela(),
                        lancamento.getDataPrevista(),
                        lancamento.getValorPrevisto()
                ))
                .toList();

        return new ParcelamentoResponse(
                parcelamento.getId(),
                parcelamento.getContratacao() != null
                        ? parcelamento.getContratacao().getId()
                        : null,
                parcelamento.getCategoria().getId(),
                parcelamento.getUsuario().getId(),
                parcelamento.getTipoMovimento(),
                parcelamento.getOrigemDestino(),
                parcelamento.getDescricao(),
                parcelamento.getValorTotal(),
                parcelamento.getQuantidadeParcelas(),
                parcelamento.getPeriodicidade(),
                parcelamento.getDataPrimeiroVencimento(),
                parcelamento.getCriadoEm(),
                parcelas
        );
    }
}
