
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.Parceiro;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParceiroRepository
        extends JpaRepository<Parceiro, Integer> {

    List<Parceiro> findByAtivoTrueOrderByNomeAsc();

    List<Parceiro>
    findByAtivoTrueAndNomeContainingIgnoreCaseOrderByNomeAsc(
            String nome
    );
}
