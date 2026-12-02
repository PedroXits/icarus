
package br.com.icarus.icarus.dto.request;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LancamentoFinanceiroRequest(

        @Positive
        Integer contratacaoId,

        @NotNull
        @Positive
        Integer categoriaId,

        @NotNull
        TipoMovimentoFinanceiro tipoMovimento,

        @NotNull
        LocalDate dataPrevista,

        @Size(max = 150)
        String origemDestino,

        @NotNull
        @DecimalMin("0.01")
        @Digits(integer = 10, fraction = 2)
        BigDecimal valorPrevisto,

        String descricao

) {
}
