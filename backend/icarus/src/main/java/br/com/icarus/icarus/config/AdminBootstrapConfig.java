
package br.com.icarus.icarus.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Locale;

@Configuration
public class AdminBootstrapConfig {

    @Bean
    @ConditionalOnProperty(
            prefix = "icarus.bootstrap.admin",
            name = "enabled",
            havingValue = "true"
    )
    public ApplicationRunner criarAdminInicial(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder,

            @Value("${icarus.bootstrap.admin.nome}")
            String nome,

            @Value("${icarus.bootstrap.admin.email}")
            String email,

            @Value("${icarus.bootstrap.admin.senha}")
            String senha
    ) {

        return args -> {

            // Verifica se já existe um ADMIN
            Long quantidadeAdmins = jdbcTemplate.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM usuarios
                    WHERE perfil = 'ADMIN'
                    """,
                    Long.class
            );

            if (quantidadeAdmins != null && quantidadeAdmins > 0) {
                return;
            }

            // Valida as informações obrigatórias
            if (nome == null || nome.isBlank()
                    || email == null || email.isBlank()
                    || senha == null || senha.length() < 12) {

                throw new IllegalStateException(
                        "Informe nome, e-mail e senha com pelo menos 12 caracteres para o ADMIN inicial."
                );
            }

            String emailNormalizado = email.trim()
                    .toLowerCase(Locale.ROOT);

            // Impede conflito com um usuário existente
            Long emailsExistentes = jdbcTemplate.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM usuarios
                    WHERE LOWER(email) = ?
                    """,
                    Long.class,
                    emailNormalizado
            );

            if (emailsExistentes != null && emailsExistentes > 0) {
                throw new IllegalStateException(
                        "O e-mail do ADMIN inicial já está cadastrado."
                );
            }

            // Armazena a senha criptografada
            String senhaHash = passwordEncoder.encode(senha);

            jdbcTemplate.update(
                    """
                    INSERT INTO usuarios (
                        nome,
                        email,
                        senha_hash,
                        perfil,
                        ativo,
                        criado_em,
                        atualizado_em
                    )
                    VALUES (
                        ?, ?, ?, 'ADMIN', TRUE,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )
                    """,
                    nome.trim(),
                    emailNormalizado,
                    senhaHash
            );
        };
    }
}
