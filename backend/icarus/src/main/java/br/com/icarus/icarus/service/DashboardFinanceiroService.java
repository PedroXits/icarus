
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.response.ComparativoFinanceiroResponse;
import br.com.icarus.icarus.dto.response.DashboardFinanceiroResponse;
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

        ResumoFinanceiroResponse previsto =
                consultarPrevisto(inicio, fim);

        ResumoFinanceiroResponse realizado =
                consultarRealizado(inicio, fim);

        // Calcula as diferencas entre realizado e previsto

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

        return new DashboardFinanceiroResponse(
                inicio,
                fim,
                previsto,
                realizado,
                comparativo
        );
    }

    // VISÃO: PREVISTO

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

    // VISÃO: REALIZADO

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

    // METODO AUXILIAR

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
