
package br.com.icarus.icarus.dto.response;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn
) {

}
