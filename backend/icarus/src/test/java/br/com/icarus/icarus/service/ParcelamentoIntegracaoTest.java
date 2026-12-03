
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.ParcelamentoRequest;
import br.com.icarus.icarus.dto.response.ParcelamentoResponse;
import br.com.icarus.icarus.enums.TipoMovimentoFinanceiro;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.security.test.context.support.WithMockUser;

import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=validate",
        "icarus.bootstrap.admin.enabled=false",
        "icarus.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
@Testcontainers
@WithMockUser(roles = "ADMIN")
class ParcelamentoIntegracaoTest {

    private static final String EMAIL_TESTE =
            "integracao@icarus.local";

    // POSTGRESQL TEMPORARIO

    @Container
    static final PostgreSQLContainer postgres =
            new PostgreSQLContainer("postgres:17-alpine")
                    .withDatabaseName("icarus_test")
                    .withUsername("teste")
                    .withPassword("teste")
                    .withInitScript("db/test-schema.sql");

    // CONECTA O SPRING AO BANCO TEMPORARIO

    @DynamicPropertySource
    static void configurarBanco(
            DynamicPropertyRegistry registry
    ) {
        registry.add(
                "spring.datasource.url",
                postgres::getJdbcUrl
        );

        registry.add(
                "spring.datasource.username",
                postgres::getUsername
        );

        registry.add(
                "spring.datasource.password",
                postgres::getPassword
        );
    }

    @Autowired
    private ParcelamentoService parcelamentoService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Integer categoriaId;

    // PREPARAR DADOS DE CADA TESTE

    @BeforeEach
    void prepararBanco() {

        jdbcTemplate.execute("""
                ALTER TABLE lancamentos_financeiros
                DROP CONSTRAINT IF EXISTS ck_teste_rollback
                """);

        jdbcTemplate.execute("""
                TRUNCATE TABLE
                    pagamentos,
                    lancamentos_financeiros,
                    parcelamentos,
                    contratacoes,
                    categorias_financeiras,
                    parceiros,
                    clientes,
                    usuarios
                RESTART IDENTITY CASCADE
                """);

        // Cria um usuario de teste

        jdbcTemplate.update("""
                INSERT INTO usuarios (
                    nome,
                    email,
                    senha_hash,
                    perfil,
                    ativo
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                "Usuario Teste",
                EMAIL_TESTE,
                "hash-exclusivo-do-teste",
                "ADMIN",
                true
        );

        // Cria uma categoria financeira de entrada

        categoriaId = jdbcTemplate.queryForObject(
                """
                INSERT INTO categorias_financeiras (
                    nome,
                    tipo_movimento,
                    ativo
                )
                VALUES (?, ?, ?)
                RETURNING id
                """,
                Integer.class,
                "Honorarios",
                "entrada",
                true
        );
    }

    // TESTE 1: SALVAR PARCELAMENTO REALMENTE NO POSTGRESQL

    @Test
    void devePersistirParcelamentoEParcelas() {

        ParcelamentoRequest request = criarRequest(
                new BigDecimal("1000.00"),
                3,
                LocalDate.of(2027, 1, 31)
        );

        ParcelamentoResponse resposta =
                parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                );

        assertNotNull(resposta.id());

        // Consulta os dados gravados no banco

        Integer totalParcelamentos =
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM parcelamentos",
                        Integer.class
                );

        Integer totalParcelas =
                jdbcTemplate.queryForObject(
                        """
                        SELECT COUNT(*)
                        FROM lancamentos_financeiros
                        WHERE parcelamento_id = ?
                        """,
                        Integer.class,
                        resposta.id()
                );

        assertEquals(1, totalParcelamentos);
        assertEquals(3, totalParcelas);

        // Verifica a distribuicao dos valores

        List<BigDecimal> valores = jdbcTemplate.query(
                """
                SELECT valor_previsto
                FROM lancamentos_financeiros
                WHERE parcelamento_id = ?
                ORDER BY numero_parcela
                """,
                (rs, rowNum) ->
                        rs.getBigDecimal("valor_previsto"),
                resposta.id()
        );

        assertEquals(
                List.of(
                        new BigDecimal("333.34"),
                        new BigDecimal("333.33"),
                        new BigDecimal("333.33")
                ),
                valores
        );

        // Verifica os vencimentos mensais

        List<LocalDate> vencimentos = jdbcTemplate.query(
                """
                SELECT data_prevista
                FROM lancamentos_financeiros
                WHERE parcelamento_id = ?
                ORDER BY numero_parcela
                """,
                (rs, rowNum) ->
                        rs.getDate("data_prevista").toLocalDate(),
                resposta.id()
        );

        assertEquals(
                List.of(
                        LocalDate.of(2027, 1, 31),
                        LocalDate.of(2027, 2, 28),
                        LocalDate.of(2027, 3, 31)
                ),
                vencimentos
        );

        // Confere que a soma corresponde ao valor total

        BigDecimal soma = valores.stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(
                0,
                soma.compareTo(new BigDecimal("1000.00"))
        );
    }

    // TESTE 2: DESFAZER TUDO QUANDO UMA PARCELA FALHAR

    @Test
    void deveExecutarRollbackQuandoUmaParcelaFalhar() {

        // Restricao exclusiva do banco temporario:
        // impede a criacao da parcela numero 2.

        jdbcTemplate.execute("""
                ALTER TABLE lancamentos_financeiros
                ADD CONSTRAINT ck_teste_rollback
                CHECK (numero_parcela <> 2)
                """);

        ParcelamentoRequest request = criarRequest(
                new BigDecimal("600.00"),
                3,
                LocalDate.of(2027, 2, 15)
        );

        // O banco devera rejeitar a segunda parcela

        assertThrows(
                DataIntegrityViolationException.class,
                () -> parcelamentoService.cadastrar(
                        request,
                        EMAIL_TESTE
                )
        );

        // Verifica se o parcelamento foi desfeito

        Integer totalParcelamentos =
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM parcelamentos",
                        Integer.class
                );

        Integer totalParcelas =
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM lancamentos_financeiros",
                        Integer.class
                );

        assertEquals(0, totalParcelamentos);
        assertEquals(0, totalParcelas);
    }

    // CRIAR REQUISICAO DE TESTE

    private ParcelamentoRequest criarRequest(
            BigDecimal valor,
            int quantidade,
            LocalDate primeiroVencimento
    ) {

        return new ParcelamentoRequest(
                null,
                categoriaId,
                TipoMovimentoFinanceiro.entrada,
                "Cliente Teste",
                "Parcelamento de teste",
                valor,
                quantidade,
                primeiroVencimento
        );
    }
}
