
package br.com.icarus.icarus.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ContratacaoRequest(

        @NotNull
        Integer clienteId,

        Integer parceiroId,

        @NotBlank
        @Size(max = 120)
        String tipoAcao,

        LocalDate dataFechamento,

        @DecimalMin("0.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal valorContratado,

        @Size(max = 80)
        String formaPagamento,

        LocalDate dataPrimeiroPagamento,

        String observacoes

) {
}
