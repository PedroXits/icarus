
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
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import br.com.icarus.icarus.repository.CategoriaFinanceiraRepository;
import br.com.icarus.icarus.repository.ContratacaoRepository;
import br.com.icarus.icarus.repository.LancamentoFinanceiroRepository;
import br.com.icarus.icarus.repository.ParcelamentoRepository;
import br.com.icarus.icarus.repository.UsuarioRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ParcelamentoServiceTest {

    private static final String EMAIL_TESTE =
            "teste@icarus.local";

    @Mock
    private ParcelamentoRepository parcelamentoRepository;

    @Mock
    private LancamentoFinanceiroRepository lancamentoRepository;

    @Mock
    private CategoriaFinanceiraRepository categoriaRepository;

    @Mock
    private ContratacaoRepository contratacaoRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private Usuario usuario;

    @Mock
    private CategoriaFinanceira categoria;

    @Mock
    private Contratacao contratacao;

    @InjectMocks
    private ParcelamentoService parcelamentoService;

    private final List<LancamentoFinanceiro> lancamentosSalvos =
            new ArrayList<>();

    // PREPARACAO

    @BeforeEach
    void prepararUsuario() {

        when(usuarioRepository.findByEmailIgnoreCase(EMAIL_TESTE))
                .thenReturn(Optional.of(usuario));

        when(usuario.isAtivo())
                .thenReturn(true);
    }

    // TESTE 1: DISTRIBUICAO DOS CENTAVOS

    @Test
    void deveDividirMilReaisEmTresParcelas() {

        prepararCategoria(TipoMovimentoCategoria.entrada);
        prepararPersistencia();

        ParcelamentoRequest request = criarRequest(
                new BigDecimal("1000.00"),
                3,
                LocalDate.of(2026, 12, 15)
        );

        ParcelamentoResponse resposta =
                parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                );

        assertEquals(42, resposta.id());

        assertEquals(3, resposta.parcelas().size());

        List<BigDecimal> valores = resposta.parcelas()
                .stream()
                .map(ParcelaResponse::valorPrevisto)
                .toList();

        assertEquals(
                List.of(
                        new BigDecimal("333.34"),
                        new BigDecimal("333.33"),
                        new BigDecimal("333.33")
                ),
                valores
        );

        // A soma precisa ser exatamente R$ 1.000,00

        BigDecimal soma = valores.stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(
                new BigDecimal("1000.00"),
                soma
        );

        // Todas as parcelas pertencem ao mesmo parcelamento

        assertTrue(lancamentosSalvos.stream()
                .allMatch(l -> l.getParcelamentoId().equals(42)));

        assertEquals(
                List.of(1, 2, 3),
                lancamentosSalvos.stream()
                        .map(LancamentoFinanceiro::getNumeroParcela)
                        .toList()
        );

        verify(parcelamentoRepository, times(1))
                .saveAndFlush(any(Parcelamento.class));

        verify(lancamentoRepository, times(1))
                .saveAll(anyList());

        verify(lancamentoRepository, times(1))
                .flush();
    }

    // TESTE 2: VENCIMENTOS NO FIM DO MES

    @Test
    void deveCalcularVencimentosIniciandoEm31DeJaneiro() {

        prepararCategoria(TipoMovimentoCategoria.entrada);
        prepararPersistencia();

        ParcelamentoRequest request = criarRequest(
                new BigDecimal("300.00"),
                3,
                LocalDate.of(2027, 1, 31)
        );

        ParcelamentoResponse resposta =
                parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                );

        List<LocalDate> vencimentos = resposta.parcelas()
                .stream()
                .map(ParcelaResponse::dataPrevista)
                .toList();

        assertEquals(
                List.of(
                        LocalDate.of(2027, 1, 31),
                        LocalDate.of(2027, 2, 28),
                        LocalDate.of(2027, 3, 31)
                ),
                vencimentos
        );
    }

    // TESTE 3: VALOR INSUFICIENTE

    @Test
    void deveRejeitarValorInsuficienteParaParcelas() {

        prepararCategoria(TipoMovimentoCategoria.entrada);

        ParcelamentoRequest request = criarRequest(
                new BigDecimal("0.02"),
                3,
                LocalDate.of(2027, 1, 15)
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                400,
                exception.getStatusCode().value()
        );

        verify(parcelamentoRepository, never())
                .saveAndFlush(any(Parcelamento.class));

        verify(lancamentoRepository, never())
                .saveAll(anyList());
    }

    // TESTE 4: CATEGORIA INCOMPATIVEL

    @Test
    void deveRejeitarCategoriaIncompativel() {

        // Categoria aceita somente saidas
        prepararCategoria(TipoMovimentoCategoria.saida);

        // Requisicao tenta registrar uma entrada
        ParcelamentoRequest request = criarRequest(
                new BigDecimal("600.00"),
                3,
                LocalDate.of(2027, 1, 15)
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                400,
                exception.getStatusCode().value()
        );

        verify(parcelamentoRepository, never())
                .saveAndFlush(any(Parcelamento.class));
    }

    // TESTE 5: CONTRATACAO CANCELADA

    @Test
    void deveRejeitarContratacaoCancelada() {

        prepararCategoria(TipoMovimentoCategoria.entrada);

        when(contratacaoRepository.findById(12))
                .thenReturn(Optional.of(contratacao));

        when(contratacao.getStatus())
                .thenReturn(StatusContratacao.cancelada);

        ParcelamentoRequest request = new ParcelamentoRequest(
                12,
                3,
                TipoMovimentoFinanceiro.entrada,
                "Cliente",
                "Honorarios parcelados",
                new BigDecimal("600.00"),
                3,
                LocalDate.of(2027, 1, 15)
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                409,
                exception.getStatusCode().value()
        );

        verify(parcelamentoRepository, never())
                .saveAndFlush(any(Parcelamento.class));
    }

    // METODOS AUXILIARES DOS TESTES

    private void prepararCategoria(
            TipoMovimentoCategoria tipo
    ) {

        when(categoriaRepository.findById(3))
                .thenReturn(Optional.of(categoria));

        when(categoria.isAtivo())
                .thenReturn(true);

        when(categoria.getTipoMovimento())
                .thenReturn(tipo);
    }

    private ParcelamentoRequest criarRequest(
            BigDecimal valor,
            int quantidade,
            LocalDate primeiroVencimento
    ) {

        return new ParcelamentoRequest(
                null,
                3,
                TipoMovimentoFinanceiro.entrada,
                "Cliente",
                "Honorarios parcelados",
                valor,
                quantidade,
                primeiroVencimento
        );
    }

    // SIMULA O SALVAMENTO NO BANCO

    private void prepararPersistencia() {

        when(usuario.getId()).thenReturn(7);
        when(categoria.getId()).thenReturn(3);

        when(parcelamentoRepository.saveAndFlush(
                any(Parcelamento.class)
        )).thenAnswer(invocation -> {

            Parcelamento parcelamento =
                    invocation.getArgument(0);

            // Simula o ID gerado pelo PostgreSQL
            ReflectionTestUtils.setField(
                    parcelamento, "id", 42
            );

            parcelamento.antesDeSalvar();

            return parcelamento;
        });

        when(lancamentoRepository.saveAll(anyList()))
                .thenAnswer(invocation -> {

                    List<LancamentoFinanceiro> lista =
                            invocation.getArgument(0);

                    for (int i = 0; i < lista.size(); i++) {

                        ReflectionTestUtils.setField(
                                lista.get(i),
                                "id",
                                i + 100
                        );
                    }

                    lancamentosSalvos.addAll(lista);

                    return lista;
                });

        when(lancamentoRepository
                .findByParcelamentoIdOrderByNumeroParcelaAsc(42))
                .thenAnswer(invocation ->
                        new ArrayList<>(lancamentosSalvos)
                );
    }
}
