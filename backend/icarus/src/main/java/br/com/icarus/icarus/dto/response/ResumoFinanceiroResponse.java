
package br.com.icarus.icarus.dto.response;

import java.math.BigDecimal;

public record ResumoFinanceiroResponse(

        BigDecimal entradas,
        BigDecimal saidas,
        BigDecimal resultadoPeriodo

) {
}
