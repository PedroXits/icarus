
package br.com.icarus.icarus.dto.request;

import br.com.icarus.icarus.enums.StatusContratacao;
import jakarta.validation.constraints.NotNull;

public record ContratacaoStatusRequest(

        @NotNull
        StatusContratacao status

) {
}
