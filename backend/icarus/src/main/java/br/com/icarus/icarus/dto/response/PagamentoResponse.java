
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record PagamentoResponse(

        Integer id,
        Integer lancamentoId,
        Integer categoriaId,
        Integer usuarioId,
        TipoMovimentoFinanceiro tipoMovimento,
        BigDecimal valor,
        LocalDate dataPagamento,
        String meioPagamento,
        String origemDestino,
        String descricao,
        String observacoes,
        Instant criadoEm

) {
}
