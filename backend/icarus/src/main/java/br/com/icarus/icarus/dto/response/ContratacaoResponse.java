
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.StatusContratacao;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ContratacaoResponse(

        Integer id,
        Integer clienteId,
        Integer parceiroId,
        StatusContratacao status,
        LocalDate dataFechamento,
        String tipoAcao,
        BigDecimal valorContratado,
        String formaPagamento,
        LocalDate dataPrimeiroPagamento,
        String observacoes,
        Instant criadoEm,
        Instant atualizadoEm

) {
}
