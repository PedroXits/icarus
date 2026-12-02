
package br.com.icarus.icarus.dto.response;

import br.com.icarus.icarus.enums.TipoMovimentoCategoria;

public record CategoriaFinanceiraResponse(

        Integer id,
        String nome,
        TipoMovimentoCategoria tipoMovimento,
        String descricao,
        boolean ativo

) {
}
