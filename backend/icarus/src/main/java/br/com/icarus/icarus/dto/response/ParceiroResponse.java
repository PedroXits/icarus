
package br.com.icarus.icarus.dto.response;

public record ParceiroResponse(

        Integer id,
        String nome,
        String telefone,
        String email,
        String observacoes,
        boolean ativo

) {
}
