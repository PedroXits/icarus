
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.response.SituacaoLancamentoResponse;
import br.com.icarus.icarus.enums.SituacaoLancamento;
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class SituacaoLancamentoService {

    private static final ZoneId FUSO_HORARIO =
            ZoneId.of("America/Sao_Paulo");

    private static final String CONSULTA_BASE = """
            SELECT
                l.id,
                l.tipo_movimento,
                l.data_prevista,
                l.valor_previsto,
                l.cancelado_em,
                COALESCE(SUM(p.valor), 0) AS valor_realizado
            FROM lancamentos_financeiros l
            LEFT JOIN pagamentos p
                ON p.lancamento_id = l.id
            """;

    private static final String AGRUPAMENTO = """
            GROUP BY
                l.id,
                l.tipo_movimento,
                l.data_prevista,
                l.valor_previsto,
                l.cancelado_em
            """;

    private final JdbcTemplate jdbcTemplate;

    public SituacaoLancamentoService(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // CONSULTAR SITUACAO DE UM LANCAMENTO

    @Transactional(readOnly = true)
    public SituacaoLancamentoResponse buscarPorId(
            Integer id
    ) {

        String sql = CONSULTA_BASE + """
                WHERE l.id = ?
                """ + AGRUPAMENTO;

        List<SituacaoLancamentoResponse> resultados =
                jdbcTemplate.query(
                        sql,
                        this::mapearResultado,
                        id
                );

        if (resultados.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Lançamento não encontrado"
            );
        }

        return resultados.get(0);
    }

    // LISTAR SITUACOES POR PERIODO

    @Transactional(readOnly = true)
    public List<SituacaoLancamentoResponse> listar(
            LocalDate inicio,
            LocalDate fim
    ) {

        if (inicio == null || fim == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe o início e o fim do período"
            );
        }

        if (inicio.isAfter(fim)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A data inicial não pode ser posterior à final"
            );
        }

        String sql = CONSULTA_BASE + """
                WHERE l.data_prevista BETWEEN ? AND ?
                """ + AGRUPAMENTO + """
                ORDER BY l.data_prevista ASC, l.id ASC
                """;

        return jdbcTemplate.query(
                sql,
                this::mapearResultado,
                Date.valueOf(inicio),
                Date.valueOf(fim)
        );
    }

    // CONVERTER CONSULTA EM RESPONSE

    private SituacaoLancamentoResponse mapearResultado(
            ResultSet rs,
            int rowNum
    ) throws SQLException {

        BigDecimal valorPrevisto =
                rs.getBigDecimal("valor_previsto");

        BigDecimal valorRealizado =
                rs.getBigDecimal("valor_realizado");

        LocalDate dataPrevista =
                rs.getDate("data_prevista").toLocalDate();

        boolean cancelado =
                rs.getObject("cancelado_em") != null;

        BigDecimal saldoPendente = valorPrevisto
                .subtract(valorRealizado)
                .max(BigDecimal.ZERO);

        if (cancelado) {
            saldoPendente = BigDecimal.ZERO;
        }

        SituacaoLancamento situacao = calcularSituacao(
                dataPrevista,
                valorPrevisto,
                valorRealizado,
                cancelado
        );

        TipoMovimentoFinanceiro tipoMovimento =
                TipoMovimentoFinanceiro.valueOf(
                        rs.getString("tipo_movimento")
                );

        return new SituacaoLancamentoResponse(
                rs.getInt("id"),
                tipoMovimento,
                dataPrevista,
                valorPrevisto,
                valorRealizado,
                saldoPendente,
                situacao
        );
    }

    // CALCULAR SITUACAO DO LANCAMENTO

    private SituacaoLancamento calcularSituacao(
            LocalDate dataPrevista,
            BigDecimal valorPrevisto,
            BigDecimal valorRealizado,
            boolean cancelado
    ) {

        if (cancelado) {
            return SituacaoLancamento.cancelado;
        }

        // Valor previsto totalmente realizado

        if (valorRealizado.compareTo(valorPrevisto) >= 0) {
            return SituacaoLancamento.quitado;
        }

        LocalDate hoje = LocalDate.now(FUSO_HORARIO);

        // Existe saldo pendente e o prazo venceu

        if (dataPrevista.isBefore(hoje) && valorRealizado.signum() == 0) {
            return SituacaoLancamento.atrasado;
        }

        // Parte do valor ja foi realizada

        if (valorRealizado.compareTo(BigDecimal.ZERO) > 0) {
            return SituacaoLancamento.parcial;
        }

        // Nenhum pagamento e prazo ainda valido

        return SituacaoLancamento.pendente;
    }
}
