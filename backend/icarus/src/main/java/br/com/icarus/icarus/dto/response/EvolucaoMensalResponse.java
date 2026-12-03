
package br.com.icarus.icarus.dto.response;

public record EvolucaoMensalResponse(

        String mes,

        ResumoFinanceiroResponse previsto,

        ResumoFinanceiroResponse realizado,

        ComparativoFinanceiroResponse comparativo

) {
}
