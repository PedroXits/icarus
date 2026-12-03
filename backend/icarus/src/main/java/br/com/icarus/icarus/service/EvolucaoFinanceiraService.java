
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.response.ComparativoFinanceiroResponse;
import br.com.icarus.icarus.dto.response.EvolucaoMensalResponse;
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
import java.time.YearMonth;
import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class EvolucaoFinanceiraService {

    private final JdbcTemplate jdbcTemplate;

    public EvolucaoFinanceiraService(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // CONSULTAR EVOLUCAO FINANCEIRA MENSAL

    @Transactional(readOnly = true)
    public List<EvolucaoMensalResponse> consultar(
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

        String sql = """
                WITH meses AS (

                    SELECT
                        serie.mes::date AS mes

                    FROM generate_series(
                        date_trunc('month', CAST(? AS DATE)),
                        date_trunc('month', CAST(? AS DATE)),
                        interval '1 month'
                    ) AS serie(mes)
                ),

                previstos AS (

                    SELECT
                        date_trunc(
                            'month',
                            data_prevista
                        )::date AS mes,

                        COALESCE(SUM(valor_previsto) FILTER (
                            WHERE tipo_movimento = 'entrada'
                        ), 0) AS entradas,

                        COALESCE(SUM(valor_previsto) FILTER (
                            WHERE tipo_movimento = 'saida'
                        ), 0) AS saidas

                    FROM lancamentos_financeiros

                    WHERE cancelado_em IS NULL
                      AND data_prevista BETWEEN ? AND ?

                    GROUP BY 1
                ),

                realizados AS (

                    SELECT
                        date_trunc(
                            'month',
                            p.data_pagamento
                        )::date AS mes,

                        COALESCE(SUM(p.valor) FILTER (
                            WHERE COALESCE(
                                l.tipo_movimento,
                                p.tipo_movimento
                            ) = 'entrada'
                        ), 0) AS entradas,

                        COALESCE(SUM(p.valor) FILTER (
                            WHERE COALESCE(
                                l.tipo_movimento,
                                p.tipo_movimento
                            ) = 'saida'
                        ), 0) AS saidas

                    FROM pagamentos p

                    LEFT JOIN lancamentos_financeiros l
                        ON l.id = p.lancamento_id

                    WHERE p.data_pagamento BETWEEN ? AND ?

                    GROUP BY 1
                )

                SELECT
                    m.mes,

                    COALESCE(pr.entradas, 0)
                        AS entradas_previstas,

                    COALESCE(pr.saidas, 0)
                        AS saidas_previstas,

                    COALESCE(re.entradas, 0)
                        AS entradas_realizadas,

                    COALESCE(re.saidas, 0)
                        AS saidas_realizadas

                FROM meses m

                LEFT JOIN previstos pr
                    ON pr.mes = m.mes

                LEFT JOIN realizados re
                    ON re.mes = m.mes

                ORDER BY m.mes ASC
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> {

                    // IDENTIFICA O MES

                    String mes = YearMonth.from(
                            rs.getDate("mes").toLocalDate()
                    ).toString();

                    // VALORES PREVISTOS

                    BigDecimal entradasPrevistas =
                            rs.getBigDecimal(
                                    "entradas_previstas"
                            );

                    BigDecimal saidasPrevistas =
                            rs.getBigDecimal(
                                    "saidas_previstas"
                            );

                    // VALORES REALIZADOS

                    BigDecimal entradasRealizadas =
                            rs.getBigDecimal(
                                    "entradas_realizadas"
                            );

                    BigDecimal saidasRealizadas =
                            rs.getBigDecimal(
                                    "saidas_realizadas"
                            );

                    // CALCULA O RESULTADO PREVISTO

                    BigDecimal resultadoPrevisto =
                            entradasPrevistas.subtract(
                                    saidasPrevistas
                            );

                    // CALCULA O RESULTADO REALIZADO

                    BigDecimal resultadoRealizado =
                            entradasRealizadas.subtract(
                                    saidasRealizadas
                            );

                    // MONTA O RESUMO PREVISTO

                    ResumoFinanceiroResponse previsto =
                            new ResumoFinanceiroResponse(
                                    entradasPrevistas,
                                    saidasPrevistas,
                                    resultadoPrevisto
                            );

                    // MONTA O RESUMO REALIZADO

                    ResumoFinanceiroResponse realizado =
                            new ResumoFinanceiroResponse(
                                    entradasRealizadas,
                                    saidasRealizadas,
                                    resultadoRealizado
                            );

                    // CALCULA AS DIFERENCAS

                    ComparativoFinanceiroResponse comparativo =
                            new ComparativoFinanceiroResponse(

                                    entradasRealizadas.subtract(
                                            entradasPrevistas
                                    ),

                                    saidasRealizadas.subtract(
                                            saidasPrevistas
                                    ),

                                    resultadoRealizado.subtract(
                                            resultadoPrevisto
                                    )
                            );

                    // RETORNA O RESULTADO MENSAL

                    return new EvolucaoMensalResponse(
                            mes,
                            previsto,
                            realizado,
                            comparativo
                    );
                },

                Date.valueOf(inicio),
                Date.valueOf(fim),

                Date.valueOf(inicio),
                Date.valueOf(fim),

                Date.valueOf(inicio),
                Date.valueOf(fim)
        );
    }
}
