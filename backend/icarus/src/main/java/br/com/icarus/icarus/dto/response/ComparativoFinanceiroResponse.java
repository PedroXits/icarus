
package br.com.icarus.icarus.dto.response;

import java.math.BigDecimal;

public record ComparativoFinanceiroResponse(

        BigDecimal diferencaEntradas,
        BigDecimal diferencaSaidas,
        BigDecimal diferencaResultado

) {
}
