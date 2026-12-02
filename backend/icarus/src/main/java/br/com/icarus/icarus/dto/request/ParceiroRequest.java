
package br.com.icarus.icarus.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ParceiroRequest(

        @NotBlank
        @Size(max = 150)
        String nome,

        @Size(max = 20)
        String telefone,

        @Email
        @Size(max = 254)
        String email,

        String observacoes

) {
}
