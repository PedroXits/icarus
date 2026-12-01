
package br.com.icarus.icarus.security;

import br.com.icarus.icarus.entity.Usuario;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final String issuer;
    private final long duracaoMinutos;

    public JwtService(
            JwtEncoder jwtEncoder,
            @Value("${icarus.jwt.issuer}") String issuer,
            @Value("${icarus.jwt.access-token-minutes}")
            long duracaoMinutos
    ) {
        this.jwtEncoder = jwtEncoder;
        this.issuer = issuer;
        this.duracaoMinutos = duracaoMinutos;
    }

    public String gerarToken(Usuario usuario) {

        if (!usuario.isAtivo()) {
            throw new IllegalStateException(
                    "Não é permitido gerar token para usuário inativo"
            );
        }

        Instant agora = Instant.now();

        Instant expiracao = agora.plus(
                duracaoMinutos,
                ChronoUnit.MINUTES
        );

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .issuedAt(agora)
                .expiresAt(expiracao)
                .subject(usuario.getEmail())
                .id(UUID.randomUUID().toString())
                .claim("usuarioId", usuario.getId())
                .claim("perfil", usuario.getPerfil())
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        return jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();
    }
}
