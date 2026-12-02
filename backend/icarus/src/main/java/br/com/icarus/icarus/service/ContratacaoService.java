
package br.com.icarus.icarus.service;

import br.com.icarus.icarus.dto.request.ContratacaoRequest;
import br.com.icarus.icarus.dto.request.ContratacaoStatusRequest;
import br.com.icarus.icarus.dto.response.ContratacaoResponse;

import br.com.icarus.icarus.entity.Cliente;
import br.com.icarus.icarus.entity.Parceiro;
import br.com.icarus.icarus.entity.Contratacao;

import br.com.icarus.icarus.enums.StatusContratacao;

import br.com.icarus.icarus.repository.ClienteRepository;
import br.com.icarus.icarus.repository.ParceiroRepository;
import br.com.icarus.icarus.repository.ContratacaoRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@PreAuthorize("hasAnyRole('ADMIN', 'ASSISTENTE')")
public class ContratacaoService {

    private final ContratacaoRepository contratacaoRepository;
    private final ClienteRepository clienteRepository;
    private final ParceiroRepository parceiroRepository;

    public ContratacaoService(
            ContratacaoRepository contratacaoRepository,
            ClienteRepository clienteRepository,
            ParceiroRepository parceiroRepository
    ) {
        this.contratacaoRepository = contratacaoRepository;
        this.clienteRepository = clienteRepository;
        this.parceiroRepository = parceiroRepository;
    }

    // CADASTRAR CONTRATACAO

    @Transactional
    public ContratacaoResponse cadastrar(
            ContratacaoRequest request
    ) {

        Contratacao contratacao = new Contratacao();

        preencherDados(contratacao, request);

        contratacao.setStatus(
                StatusContratacao.em_andamento
        );

        Contratacao salva =
                contratacaoRepository.save(contratacao);

        return converterParaResponse(salva);
    }

    // BUSCAR POR ID

    @Transactional(readOnly = true)
    public ContratacaoResponse buscarPorId(Integer id) {

        Contratacao contratacao = buscarEntidadePorId(id);

        return converterParaResponse(contratacao);
    }

    // LISTAR E FILTRAR POR STATUS

    @Transactional(readOnly = true)
    public List<ContratacaoResponse> listar(
            StatusContratacao status
    ) {

        List<Contratacao> contratacoes;

        if (status == null) {
            contratacoes = contratacaoRepository
                    .findAllByOrderByIdDesc();
        } else {
            contratacoes = contratacaoRepository
                    .findByStatusOrderByIdDesc(status);
        }

        return contratacoes.stream()
                .map(this::converterParaResponse)
                .toList();
    }

    // ATUALIZAR CONTRATACAO

    @Transactional
    public ContratacaoResponse atualizar(
            Integer id,
            ContratacaoRequest request
    ) {

        Contratacao contratacao = buscarEntidadePorId(id);

        preencherDados(contratacao, request);

        Contratacao atualizada =
                contratacaoRepository.save(contratacao);

        return converterParaResponse(atualizada);
    }

    // ALTERAR STATUS

    @Transactional
    public ContratacaoResponse alterarStatus(
            Integer id,
            ContratacaoStatusRequest request
    ) {

        Contratacao contratacao = buscarEntidadePorId(id);

        contratacao.setStatus(request.status());

        Contratacao atualizada =
                contratacaoRepository.save(contratacao);

        return converterParaResponse(atualizada);
    }

    // METODOS AUXILIARES

    private Contratacao buscarEntidadePorId(Integer id) {

        return contratacaoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Contratação não encontrada"
                ));
    }

    private void preencherDados(
            Contratacao contratacao,
            ContratacaoRequest request
    ) {

        // Busca o cliente vinculado

        Cliente cliente = clienteRepository
                .findById(request.clienteId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cliente não encontrado"
                ));

        contratacao.setCliente(cliente);

        // O parceiro é opcional

        Parceiro parceiro = null;

        if (request.parceiroId() != null) {

            parceiro = parceiroRepository
                    .findById(request.parceiroId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Parceiro não encontrado"
                    ));

            if (!parceiro.isAtivo()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Não é possível vincular um parceiro inativo"
                );
            }
        }

        contratacao.setParceiro(parceiro);

        contratacao.setTipoAcao(
                request.tipoAcao().trim()
        );

        contratacao.setDataFechamento(
                request.dataFechamento()
        );

        contratacao.setValorContratado(
                request.valorContratado()
        );

        contratacao.setFormaPagamento(
                normalizarOpcional(request.formaPagamento())
        );

        contratacao.setDataPrimeiroPagamento(
                request.dataPrimeiroPagamento()
        );

        contratacao.setObservacoes(
                normalizarOpcional(request.observacoes())
        );
    }

    private String normalizarOpcional(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    private ContratacaoResponse converterParaResponse(
            Contratacao contratacao
    ) {

        return new ContratacaoResponse(
                contratacao.getId(),
                contratacao.getCliente().getId(),
                contratacao.getParceiro() != null
                        ? contratacao.getParceiro().getId()
                        : null,
                contratacao.getStatus(),
                contratacao.getDataFechamento(),
                contratacao.getTipoAcao(),
                contratacao.getValorContratado(),
                contratacao.getFormaPagamento(),
                contratacao.getDataPrimeiroPagamento(),
                contratacao.getObservacoes(),
                contratacao.getCriadoEm(),
                contratacao.getAtualizadoEm()
        );
    }
}
