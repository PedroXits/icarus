
package br.com.icarus.icarus.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelarLancamentoRequest(

        @NotBlank
        @Size(max = 500)
        String motivo

) {
}
