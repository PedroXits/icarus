
package br.com.icarus.icarus.dto.response;

import java.time.Instant;

public record UsuarioResponse(

        Integer id,
        String nome,
        String email,
        String perfil,
        boolean ativo,
        Instant criadoEm,
        Instant atualizadoEm

) {}
