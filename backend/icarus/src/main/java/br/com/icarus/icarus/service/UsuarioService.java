
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.UsuarioRequest;
import br.com.icarus.icarus.dto.request.UsuarioAtualizacaoRequest;
import br.com.icarus.icarus.dto.response.UsuarioResponse;
import br.com.icarus.icarus.entity.Usuario;
import br.com.icarus.icarus.repository.UsuarioRepository;
import br.com.icarus.icarus.dto.request.AlterarSenhaRequest;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // CADASTRAR USUÁRIO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UsuarioResponse cadastrar(UsuarioRequest request) {

        String email = normalizarEmail(request.email());

        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "E-mail já cadastrado"
            );
        }

        if (!List.of("ADMIN", "ASSISTENTE")
                .contains(request.perfil())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Perfil inválido"
            );
        }

        if (request.senha()
                .getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A senha excede o limite permitido"
            );
        }

        Usuario usuario = new Usuario();

        usuario.setNome(request.nome().trim());
        usuario.setEmail(email);
        usuario.setSenhaHash(
                passwordEncoder.encode(request.senha())
        );
        usuario.setPerfil(request.perfil());
        usuario.setAtivo(true);

        Usuario usuarioSalvo = usuarioRepository.save(usuario);

        return converterParaResponse(usuarioSalvo);
    }

    // BUSCAR POR ID

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public UsuarioResponse buscarPorId(Integer id) {

        Usuario usuario = buscarEntidadePorId(id);

        return converterParaResponse(usuario);
    }

    // BUSCAR POR E-MAIL

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public UsuarioResponse buscarPorEmail(String email) {
        return consultarPorEmail(email);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public UsuarioResponse minhaConta() {
        return consultarPorEmail(org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getName());
    }

    private UsuarioResponse consultarPorEmail(String email) {

        String emailNormalizado = normalizarEmail(email);

        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(emailNormalizado)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário não encontrado"
                ));

        return converterParaResponse(usuario);
    }

    // BUSCAR POR NOME

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<UsuarioResponse> buscarPorNome(String nome) {

        if (nome == null || nome.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe um nome para pesquisa"
            );
        }

        return usuarioRepository
                .findByNomeContainingIgnoreCase(nome.trim())
                .stream()
                .map(this::converterParaResponse)
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarTodos() {
        return usuarioRepository.findAll(org.springframework.data.domain.Sort.by("nome", "id"))
                .stream().map(this::converterParaResponse).toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void excluir(Integer id, String emailLogado) {
        Usuario usuario = buscarEntidadePorId(id);
        if (usuario.getEmail().equalsIgnoreCase(emailLogado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não é permitido excluir sua própria conta");
        }
        if (usuario.isAtivo() && "ADMIN".equals(usuario.getPerfil())
                && usuarioRepository.countByPerfilAndAtivoTrue("ADMIN") <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não é permitido excluir o último administrador ativo");
        }
        try {
            usuarioRepository.delete(usuario);
            usuarioRepository.flush();
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Este usuário possui registros vinculados. Você pode desativar a conta.", ex);
        }
    }

    // LISTAR USUÁRIOS ATIVOS

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarAtivos() {

        return usuarioRepository.findByAtivoTrue()
                .stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // ATUALIZAR USUÁRIO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void atualizar(
            Integer id,
            UsuarioAtualizacaoRequest request,
            String emailLogado
    ) {

        Usuario usuario = buscarEntidadePorId(id);

        String novoEmail = normalizarEmail(request.email());

        // Verifica se outro usuário já utiliza o e-mail

        if (usuarioRepository
                .existsByEmailIgnoreCaseAndIdNot(novoEmail, id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "E-mail já cadastrado"
            );
        }

        // Verifica se o perfil informado é válido

        if (!List.of("ADMIN", "ASSISTENTE")
                .contains(request.perfil())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Perfil inválido"
            );
        }

        boolean alterandoPerfil =
                !usuario.getPerfil().equals(request.perfil());

        // Impede o administrador de alterar o próprio perfil

        if (alterandoPerfil
                && usuario.getEmail().equalsIgnoreCase(emailLogado)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Não é permitido alterar seu próprio perfil"
            );
        }

        // Verifica se o usuário está perdendo o perfil ADMIN

        boolean removendoAdmin =
                "ADMIN".equals(usuario.getPerfil())
                        && !"ADMIN".equals(request.perfil());

        // Impede remover o último administrador ativo

        if (removendoAdmin
                && usuario.isAtivo()
                && usuarioRepository
                .countByPerfilAndAtivoTrue("ADMIN") <= 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é permitido remover o último administrador ativo"
            );
        }

        // Atualiza os dados do usuário

        usuario.setNome(request.nome().trim());
        usuario.setEmail(novoEmail);
        usuario.setPerfil(request.perfil());
        usuario.setAtualizadoEm(Instant.now());

        // O JPA persiste as alterações ao concluir a transação
    }

    // DESATIVAR USUÁRIO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UsuarioResponse desativar(Integer id) {

        Usuario usuario = buscarEntidadePorId(id);

        if (!usuario.isAtivo()) {
            return converterParaResponse(usuario);
        }

        Authentication autenticacao =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        // Impede desativar a própria conta

        if (autenticacao != null
                && usuario.getEmail().equalsIgnoreCase(
                autenticacao.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é permitido desativar sua própria conta"
            );
        }

        // Impede desativar o último administrador

        if ("ADMIN".equals(usuario.getPerfil())
                && usuarioRepository
                .countByPerfilAndAtivoTrue("ADMIN") <= 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é possível desativar o último administrador"
            );
        }

        usuario.setAtivo(false);
        usuario.setAtualizadoEm(Instant.now());

        Usuario usuarioAtualizado =
                usuarioRepository.save(usuario);

        return converterParaResponse(usuarioAtualizado);
    }

    // REATIVAR USUÁRIO

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UsuarioResponse reativar(Integer id) {

        Usuario usuario = buscarEntidadePorId(id);

        // Se o usuário já estiver ativo, retorna seus dados
        if (usuario.isAtivo()) {
            return converterParaResponse(usuario);
        }

        // Reativa a conta
        usuario.setAtivo(true);
        usuario.setAtualizadoEm(Instant.now());

        Usuario usuarioAtualizado =
                usuarioRepository.save(usuario);

        return converterParaResponse(usuarioAtualizado);
    }

    // ALTERAR A PRÓPRIA SENHA

    @PreAuthorize("isAuthenticated()")
    @Transactional
    public void alterarMinhaSenha(
            String emailLogado,
            AlterarSenhaRequest request
    ) {

        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(
                        normalizarEmail(emailLogado)
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuário não encontrado"
                ));

        // Verifica se a conta está ativa
        if (!usuario.isAtivo()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Usuário inativo"
            );
        }

        // Confere a senha atual
        if (!passwordEncoder.matches(
                request.senhaAtual(),
                usuario.getSenhaHash()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Senha atual incorreta"
            );
        }

        // Respeita o limite de bytes do BCrypt
        if (request.novaSenha()
                .getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A nova senha excede o limite permitido"
            );
        }

        // Impede reutilizar a senha atual
        if (passwordEncoder.matches(
                request.novaSenha(),
                usuario.getSenhaHash()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A nova senha deve ser diferente da atual"
            );
        }

        // Criptografa e atualiza a senha
        usuario.setSenhaHash(
                passwordEncoder.encode(request.novaSenha())
        );

        usuario.setAtualizadoEm(Instant.now());
    }

    // MÉTODOS AUXILIARES

    private Usuario buscarEntidadePorId(Integer id) {

        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário não encontrado"
                ));
    }

    private String normalizarEmail(String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe um e-mail"
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private UsuarioResponse converterParaResponse(
            Usuario usuario
    ) {

        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                usuario.isAtivo(),
                usuario.getCriadoEm(),
                usuario.getAtualizadoEm()
        );
    }
}
