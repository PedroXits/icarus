
package br.com.icarus.icarus.dto.request;

import br.com.icarus.icarus.enums.TipoMovimentoCategoria;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CategoriaFinanceiraRequest(

        @NotBlank
        @Size(max = 80)
        String nome,

        @NotNull
        TipoMovimentoCategoria tipoMovimento,

        String descricao

) {
}
