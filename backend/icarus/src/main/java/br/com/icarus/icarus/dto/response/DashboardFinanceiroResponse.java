
package br.com.icarus.icarus.dto.response;

import java.time.LocalDate;

public record DashboardFinanceiroResponse(

        LocalDate inicio,
        LocalDate fim,

        ResumoFinanceiroResponse previsto,
        ResumoFinanceiroResponse realizado,
        ComparativoFinanceiroResponse comparativo,

        PendenciasFinanceirasResponse pendencias

) {
}
