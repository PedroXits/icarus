
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.Pagamento;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PagamentoRepository
        extends JpaRepository<Pagamento, Integer> {

    List<Pagamento>
    findAllByOrderByDataPagamentoDescIdDesc();

    List<Pagamento>
    findByDataPagamentoBetweenOrderByDataPagamentoDescIdDesc(
            LocalDate inicio,
            LocalDate fim
    );

    List<Pagamento>
    findByLancamento_IdOrderByDataPagamentoAscIdAsc(
            Integer lancamentoId
    );

    @Query("""
            SELECT SUM(p.valor)
            FROM Pagamento p
            WHERE p.lancamento.id = :lancamentoId
            """)
    BigDecimal somarPorLancamento(
            @Param("lancamentoId") Integer lancamentoId
    );
}
