
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record LancamentoFinanceiroResponse(

        Integer id,
        Integer contratacaoId,
        Integer parcelamentoId,
        Integer categoriaId,
        Integer usuarioId,
        TipoMovimentoFinanceiro tipoMovimento,
        LocalDate dataPrevista,
        String origemDestino,
        BigDecimal valorPrevisto,
        Integer numeroParcela,
        String descricao,
        Instant canceladoEm,
        String motivoCancelamento,
        Instant criadoEm,
        Instant atualizadoEm

) {
}
