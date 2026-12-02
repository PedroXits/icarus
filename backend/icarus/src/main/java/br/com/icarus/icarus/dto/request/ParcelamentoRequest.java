
package br.com.icarus.icarus.dto.request;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ParcelamentoRequest(

        @Positive
        Integer contratacaoId,

        @NotNull
        @Positive
        Integer categoriaId,

        @NotNull
        TipoMovimentoFinanceiro tipoMovimento,

        @Size(max = 150)
        String origemDestino,

        String descricao,

        @NotNull
        @DecimalMin("0.02")
        @Digits(integer = 10, fraction = 2)
        BigDecimal valorTotal,

        @NotNull
        @Min(2)
        @Max(120)
        Integer quantidadeParcelas,

        @NotNull
        LocalDate dataPrimeiroVencimento

) {
}
