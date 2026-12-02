
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ParcelamentoResponse(

        Integer id,
        Integer contratacaoId,
        Integer categoriaId,
        Integer usuarioId,
        TipoMovimentoFinanceiro tipoMovimento,
        String origemDestino,
        String descricao,
        BigDecimal valorTotal,
        Integer quantidadeParcelas,
        String periodicidade,
        LocalDate dataPrimeiroVencimento,
        Instant criadoEm,
        List<ParcelaResponse> parcelas

) {
}
