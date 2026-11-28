
package br.com.icarus.icarus.repository;

import br.com.icarus.icarus.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(
            String email,
            Integer id
    );

    List<Usuario> findByNomeContainingIgnoreCase(String nome);

    List<Usuario> findByAtivoTrue();

    long countByPerfilAndAtivoTrue(String perfil);

}
