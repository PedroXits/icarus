
package br.com.icarus.icarus.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UsuarioRequest(

        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 120)
        String nome,

        @NotBlank(message = "O e-mail é obrigatório")
        @Email(message = "E-mail inválido")
        @Size(max = 254)
        String email,

        @NotBlank(message = "A senha é obrigatória")
        @Size(min = 8, max = 64,
                message = "A senha deve conter entre 8 e 64 caracteres")
        String senha,

        @NotBlank(message = "O perfil é obrigatório")
        @Pattern(
                regexp = "ADMIN|ASSISTENTE",
                message = "Perfil inválido"
        )
        String perfil

) {}
