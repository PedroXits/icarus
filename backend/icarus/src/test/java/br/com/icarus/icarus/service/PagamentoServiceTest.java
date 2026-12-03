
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

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PagamentoServiceTest {

    private static final String EMAIL_TESTE =
            "teste@icarus.local";

    private static final LocalDate DATA_TESTE =
            LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    @Mock
    private PagamentoRepository pagamentoRepository;

    @Mock
    private LancamentoFinanceiroRepository lancamentoRepository;

    @Mock
    private CategoriaFinanceiraRepository categoriaRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private Usuario usuario;

    @Mock
    private LancamentoFinanceiro lancamento;

    @Mock
    private CategoriaFinanceira categoria;

    @InjectMocks
    private PagamentoService pagamentoService;

    // PREPARACAO DOS TESTES

    @BeforeEach
    void prepararUsuario() {

        when(usuarioRepository.findByEmailIgnoreCase(EMAIL_TESTE))
                .thenReturn(Optional.of(usuario));

        when(usuario.isAtivo()).thenReturn(true);
    }

    // TESTE 1: PAGAMENTO PARCIAL VALIDO

    @Test
    void deveRegistrarPagamentoParcial() {

        PagamentoRequest request =
                criarPagamentoVinculado("200.00");

        when(lancamentoRepository.buscarPorIdComBloqueio(10))
                .thenReturn(Optional.of(lancamento));

        when(lancamento.getId()).thenReturn(10);

        when(lancamento.getValorPrevisto())
                .thenReturn(new BigDecimal("600.00"));

        when(pagamentoRepository.somarPorLancamento(10))
                .thenReturn(new BigDecimal("100.00"));

        when(lancamento.getCategoria())
                .thenReturn(categoria);

        when(categoria.getId()).thenReturn(3);

        when(lancamento.getTipoMovimento())
                .thenReturn(TipoMovimentoFinanceiro.entrada);

        when(usuario.getId()).thenReturn(7);

        when(pagamentoRepository.saveAndFlush(any(Pagamento.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0)
                );

        PagamentoResponse resposta =
                pagamentoService.registrar(
                        request,
                        EMAIL_TESTE
                );

        assertNotNull(resposta);

        assertEquals(
                new BigDecimal("200.00"),
                resposta.valor()
        );

        assertEquals(10, resposta.lancamentoId());

        assertEquals(
                TipoMovimentoFinanceiro.entrada,
                resposta.tipoMovimento()
        );

        verify(pagamentoRepository, times(1))
                .saveAndFlush(any(Pagamento.class));
    }

    // TESTE 2: PAGAMENTO MAIOR QUE O SALDO

    @Test
    void deveRejeitarPagamentoAcimaDoSaldo() {

        PagamentoRequest request =
                criarPagamentoVinculado("200.00");

        when(lancamentoRepository.buscarPorIdComBloqueio(10))
                .thenReturn(Optional.of(lancamento));

        when(lancamento.getId()).thenReturn(10);

        when(lancamento.getValorPrevisto())
                .thenReturn(new BigDecimal("600.00"));

        // Ja foram realizados R$ 500,00.
        // Restam somente R$ 100,00.

        when(pagamentoRepository.somarPorLancamento(10))
                .thenReturn(new BigDecimal("500.00"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> pagamentoService.registrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                409,
                exception.getStatusCode().value()
        );

        verify(pagamentoRepository, never())
                .saveAndFlush(any(Pagamento.class));
    }

    // TESTE 3: LANCAMENTO CANCELADO

    @Test
    void deveRejeitarPagamentoDeLancamentoCancelado() {

        PagamentoRequest request =
                criarPagamentoVinculado("150.00");

        when(lancamentoRepository.buscarPorIdComBloqueio(10))
                .thenReturn(Optional.of(lancamento));

        when(lancamento.getCanceladoEm())
                .thenReturn(Instant.now());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> pagamentoService.registrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                409,
                exception.getStatusCode().value()
        );

        verify(pagamentoRepository, never())
                .saveAndFlush(any(Pagamento.class));
    }

    // TESTE 4: CATEGORIA INCOMPATIVEL

    @Test
    void deveRejeitarCategoriaIncompativel() {

        PagamentoRequest request = new PagamentoRequest(
                null,
                3,
                TipoMovimentoFinanceiro.entrada,
                new BigDecimal("100.00"),
                DATA_TESTE,
                "Pix",
                "Cliente",
                "Recebimento",
                null
        );

        when(categoriaRepository.findById(3))
                .thenReturn(Optional.of(categoria));

        when(categoria.isAtivo()).thenReturn(true);

        // A categoria aceita apenas saidas,
        // mas o pagamento foi informado como entrada.

        when(categoria.getTipoMovimento())
                .thenReturn(TipoMovimentoCategoria.saida);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> pagamentoService.registrar(
                        request,
                        EMAIL_TESTE
                )
        );

        assertEquals(
                400,
                exception.getStatusCode().value()
        );

        verify(pagamentoRepository, never())
                .saveAndFlush(any(Pagamento.class));
    }

    // METODO AUXILIAR DOS TESTES

    private PagamentoRequest criarPagamentoVinculado(
            String valor
    ) {

        return new PagamentoRequest(
                10,
                null,
                null,
                new BigDecimal(valor),
                DATA_TESTE,
                "Pix",
                "Cliente",
                "Pagamento parcial",
                null
        );
    }
}
