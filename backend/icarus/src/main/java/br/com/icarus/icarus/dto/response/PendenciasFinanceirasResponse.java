
package br.com.icarus.icarus.dto.response;

import java.math.BigDecimal;

public record PendenciasFinanceirasResponse(

        BigDecimal aReceber,
        BigDecimal aPagar,

        BigDecimal recebimentosAtrasados,
        BigDecimal pagamentosAtrasados,

        long quantidadePendentes,
        long quantidadeParciais,
        long quantidadeAtrasados,
        long quantidadeQuitados,
        long quantidadeCancelados

) {
}
