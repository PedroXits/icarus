
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.Parcelamento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParcelamentoRepository
        extends JpaRepository<Parcelamento, Integer> {

    List<Parcelamento> findAllByOrderByIdDesc();
}
