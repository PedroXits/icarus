
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.Contratacao;
import br.com.icarus.icarus.enums.StatusContratacao;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContratacaoRepository
        extends JpaRepository<Contratacao, Integer> {

    List<Contratacao> findAllByOrderByIdDesc();

    List<Contratacao> findByStatusOrderByIdDesc(
            StatusContratacao status
    );
}
