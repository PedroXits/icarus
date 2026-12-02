
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.LancamentoFinanceiro;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface LancamentoFinanceiroRepository
        extends JpaRepository<LancamentoFinanceiro, Integer> {

    List<LancamentoFinanceiro>
    findAllByOrderByDataPrevistaDescIdDesc();

    List<LancamentoFinanceiro>
    findByDataPrevistaBetweenOrderByDataPrevistaDescIdDesc(
            LocalDate inicio,
            LocalDate fim
    );

    @Query(
            value = """
            SELECT COUNT(*)
            FROM pagamentos
            WHERE lancamento_id = :lancamentoId
            """,
            nativeQuery = true
    )
    long contarPagamentosVinculados(
            @Param("lancamentoId") Integer lancamentoId
    );

    List<LancamentoFinanceiro>
    findByParcelamentoIdOrderByNumeroParcelaAsc(Integer parcelamentoId);
}
