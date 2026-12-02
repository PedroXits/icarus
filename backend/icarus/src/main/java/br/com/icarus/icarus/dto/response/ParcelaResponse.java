
package br.com.icarus.icarus.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ParcelaResponse(

        Integer lancamentoId,
        Integer numeroParcela,
        LocalDate dataPrevista,
        BigDecimal valorPrevisto

) {
}
