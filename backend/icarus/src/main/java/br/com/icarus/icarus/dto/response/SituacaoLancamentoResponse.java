
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.SituacaoLancamento;
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SituacaoLancamentoResponse(

        Integer lancamentoId,
        TipoMovimentoFinanceiro tipoMovimento,
        LocalDate dataPrevista,
        BigDecimal valorPrevisto,
        BigDecimal valorRealizado,
        BigDecimal saldoPendente,
        SituacaoLancamento situacao

) {
}
