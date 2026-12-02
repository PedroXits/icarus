
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.CategoriaFinanceira;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoriaFinanceiraRepository
        extends JpaRepository<CategoriaFinanceira, Integer> {

    List<CategoriaFinanceira> findByAtivoTrueOrderByNomeAsc();

    List<CategoriaFinanceira>
    findByAtivoTrueAndNomeContainingIgnoreCaseOrderByNomeAsc(
            String nome
    );
}
