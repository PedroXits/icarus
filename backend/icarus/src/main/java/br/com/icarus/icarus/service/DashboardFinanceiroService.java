
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.response.ComparativoFinanceiroResponse;
import br.com.icarus.icarus.dto.response.DashboardFinanceiroResponse;
import br.com.icarus.icarus.dto.response.PendenciasFinanceirasResponse;
import br.com.icarus.icarus.dto.response.ResumoFinanceiroResponse;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class DashboardFinanceiroService {

    private final JdbcTemplate jdbcTemplate;

    public DashboardFinanceiroService(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // CONSULTAR DASHBOARD FINANCEIRO

    @Transactional(readOnly = true)
    public DashboardFinanceiroResponse consultar(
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

        // Consulta os valores previstos

        ResumoFinanceiroResponse previsto =
                consultarPrevisto(inicio, fim);

        // Consulta os valores efetivamente realizados

        ResumoFinanceiroResponse realizado =
                consultarRealizado(inicio, fim);

        // Calcula as diferenças entre realizado e previsto

        ComparativoFinanceiroResponse comparativo =
                new ComparativoFinanceiroResponse(

                        realizado.entradas().subtract(
                                previsto.entradas()
                        ),

                        realizado.saidas().subtract(
                                previsto.saidas()
                        ),

                        realizado.resultadoPeriodo().subtract(
                                previsto.resultadoPeriodo()
                        )
                );

        // Consulta os valores pendentes e atrasados

        PendenciasFinanceirasResponse pendencias =
                consultarPendencias(inicio, fim);

        // Retorna todos os indicadores do dashboard

        return new DashboardFinanceiroResponse(
                inicio,
                fim,
                previsto,
                realizado,
                comparativo,
                pendencias
        );
    }

    // VISAO: PREVISTO

    private ResumoFinanceiroResponse consultarPrevisto(
            LocalDate inicio,
            LocalDate fim
    ) {

        String sql = """
                SELECT
                    COALESCE(SUM(
                        CASE
                            WHEN tipo_movimento = 'entrada'
                            THEN valor_previsto
                            ELSE 0
                        END
                    ), 0) AS entradas,

                    COALESCE(SUM(
                        CASE
                            WHEN tipo_movimento = 'saida'
                            THEN valor_previsto
                            ELSE 0
                        END
                    ), 0) AS saidas

                FROM lancamentos_financeiros

                WHERE cancelado_em IS NULL
                  AND data_prevista BETWEEN ? AND ?
                """;

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> criarResumo(
                        rs.getBigDecimal("entradas"),
                        rs.getBigDecimal("saidas")
                ),
                Date.valueOf(inicio),
                Date.valueOf(fim)
        );
    }

    // VISAO: REALIZADO

    private ResumoFinanceiroResponse consultarRealizado(
            LocalDate inicio,
            LocalDate fim
    ) {

        String sql = """
                SELECT
                    COALESCE(SUM(
                        CASE
                            WHEN COALESCE(
                                l.tipo_movimento,
                                p.tipo_movimento
                            ) = 'entrada'
                            THEN p.valor
                            ELSE 0
                        END
                    ), 0) AS entradas,

                    COALESCE(SUM(
                        CASE
                            WHEN COALESCE(
                                l.tipo_movimento,
                                p.tipo_movimento
                            ) = 'saida'
                            THEN p.valor
                            ELSE 0
                        END
                    ), 0) AS saidas

                FROM pagamentos p

                LEFT JOIN lancamentos_financeiros l
                    ON l.id = p.lancamento_id

                WHERE p.data_pagamento BETWEEN ? AND ?
                """;

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> criarResumo(
                        rs.getBigDecimal("entradas"),
                        rs.getBigDecimal("saidas")
                ),
                Date.valueOf(inicio),
                Date.valueOf(fim)
        );
    }

    // INDICADORES: PENDENCIAS E ATRASOS

    private PendenciasFinanceirasResponse consultarPendencias(
            LocalDate inicio,
            LocalDate fim
    ) {

        String sql = """
                WITH periodo AS (

                    SELECT
                        id,
                        tipo_movimento,
                        data_prevista,
                        valor_previsto,
                        cancelado_em

                    FROM lancamentos_financeiros

                    WHERE data_prevista BETWEEN ? AND ?
                ),

                pagos AS (

                    SELECT
                        p.lancamento_id,
                        SUM(p.valor) AS total_realizado

                    FROM pagamentos p

                    JOIN periodo l
                        ON l.id = p.lancamento_id

                    GROUP BY p.lancamento_id
                ),

                classificados AS (

                    SELECT
                        l.tipo_movimento,

                        GREATEST(
                            l.valor_previsto
                            - COALESCE(p.total_realizado, 0),
                            0
                        ) AS saldo_pendente,
                        l.data_prevista < ? AND l.cancelado_em IS NULL AS vencido,

                        CASE
                            WHEN l.cancelado_em IS NOT NULL
                                THEN 'cancelado'

                            WHEN COALESCE(p.total_realizado, 0)
                                    >= l.valor_previsto
                                THEN 'quitado'

                            WHEN l.data_prevista < ? AND COALESCE(p.total_realizado, 0) = 0
                                THEN 'atrasado'

                            WHEN COALESCE(p.total_realizado, 0) > 0
                                THEN 'parcial'

                            ELSE 'pendente'
                        END AS situacao

                    FROM periodo l

                    LEFT JOIN pagos p
                        ON p.lancamento_id = l.id
                )

                SELECT

                    COALESCE(SUM(saldo_pendente) FILTER (
                        WHERE tipo_movimento = 'entrada'
                          AND situacao IN (
                              'pendente',
                              'parcial',
                              'atrasado'
                          )
                    ), 0) AS a_receber,

                    COALESCE(SUM(saldo_pendente) FILTER (
                        WHERE tipo_movimento = 'saida'
                          AND situacao IN (
                              'pendente',
                              'parcial',
                              'atrasado'
                          )
                    ), 0) AS a_pagar,

                    COALESCE(SUM(saldo_pendente) FILTER (
                        WHERE tipo_movimento = 'entrada'
                          AND vencido
                    ), 0) AS recebimentos_atrasados,

                    COALESCE(SUM(saldo_pendente) FILTER (
                        WHERE tipo_movimento = 'saida'
                          AND vencido
                    ), 0) AS pagamentos_atrasados,

                    COUNT(*) FILTER (
                        WHERE situacao = 'pendente'
                    ) AS qtd_pendentes,

                    COUNT(*) FILTER (
                        WHERE situacao = 'parcial'
                    ) AS qtd_parciais,

                    COUNT(*) FILTER (
                        WHERE situacao = 'atrasado'
                    ) AS qtd_atrasados,

                    COUNT(*) FILTER (
                        WHERE situacao = 'quitado'
                    ) AS qtd_quitados,

                    COUNT(*) FILTER (
                        WHERE situacao = 'cancelado'
                    ) AS qtd_cancelados

                FROM classificados
                """;

        LocalDate hoje = LocalDate.now(
                ZoneId.of("America/Sao_Paulo")
        );

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> new PendenciasFinanceirasResponse(

                        rs.getBigDecimal("a_receber"),
                        rs.getBigDecimal("a_pagar"),

                        rs.getBigDecimal("recebimentos_atrasados"),
                        rs.getBigDecimal("pagamentos_atrasados"),

                        rs.getLong("qtd_pendentes"),
                        rs.getLong("qtd_parciais"),
                        rs.getLong("qtd_atrasados"),
                        rs.getLong("qtd_quitados"),
                        rs.getLong("qtd_cancelados")
                ),
                Date.valueOf(inicio),
                Date.valueOf(fim),
                Date.valueOf(hoje),
                Date.valueOf(hoje)
        );
    }

    // METODO AUXILIAR: CRIAR RESUMO FINANCEIRO

    private ResumoFinanceiroResponse criarResumo(
            BigDecimal entradas,
            BigDecimal saidas
    ) {

        BigDecimal resultadoPeriodo =
                entradas.subtract(saidas);

        return new ResumoFinanceiroResponse(
                entradas,
                saidas,
                resultadoPeriodo
        );
    }
}
