
package br.com.icarus.icarus.dto.request;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PagamentoRequest(

        @Positive
        Integer lancamentoId,

        @Positive
        Integer categoriaId,

        TipoMovimentoFinanceiro tipoMovimento,

        @NotNull
        @DecimalMin("0.01")
        @Digits(integer = 10, fraction = 2)
        BigDecimal valor,

        @NotNull
        LocalDate dataPagamento,

        @Size(max = 40)
        String meioPagamento,

        @Size(max = 150)
        String origemDestino,

        String descricao,

        String observacoes

) {
}
