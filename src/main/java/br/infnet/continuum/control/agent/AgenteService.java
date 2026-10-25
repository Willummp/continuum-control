package br.infnet.continuum.control.agent;

import br.infnet.continuum.control.common.cache.CacheInvalidator;
import br.infnet.continuum.control.common.exception.BusinessException;
import br.infnet.continuum.control.common.exception.ResourceNotFoundException;
import br.infnet.continuum.control.mission.MissaoRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AgenteService {

    public record CreateAgente(@NotBlank String nome, @NotBlank String codinome, @NotBlank String especialidade) {}
    public record UpdateAgente(String nome, String especialidade) {}
    public record AlterarSituacaoReq(@NotNull SituacaoAgente situacao) {}

    private final AgenteRepository agentes;
    private final MissaoRepository missoes;
    private final CacheInvalidator cache;

    public AgenteService(AgenteRepository agentes, MissaoRepository missoes, CacheInvalidator cache) {
        this.agentes = agentes;
        this.missoes = missoes;
        this.cache = cache;
    }

    public Agente criar(CreateAgente req) {
        Agente salvo = agentes.save(new Agente(req.nome(), req.codinome(), req.especialidade()));
        cache.invalidate();
        return salvo;
    }

    public Page<Agente> listar(SituacaoAgente situacao, String especialidade, Pageable pageable) {
        if (situacao != null) return agentes.findBySituacao(situacao, pageable);
        if (especialidade != null) return agentes.findByEspecialidadeIgnoreCase(especialidade, pageable);
        return agentes.findAll(pageable);
    }

    public Agente buscar(UUID id) {
        return agentes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Agente não encontrado"));
    }

    public Agente atualizar(UUID id, UpdateAgente req) {
        Agente a = buscar(id);
        if (req.nome() != null) a.setNome(req.nome());
        if (req.especialidade() != null) a.setEspecialidade(req.especialidade());
        Agente salvo = agentes.save(a);
        cache.invalidate();
        return salvo;
    }

    public void remover(UUID id) {
        Agente a = buscar(id);
        boolean temHistorico = missoes.findAll().stream()
                .anyMatch(m -> m.getAgentes().stream().anyMatch(ag -> ag.getId().equals(id)));
        if (temHistorico) {
            throw new BusinessException("Agente com histórico em missões não pode ser removido");
        }
        agentes.delete(a);
        cache.invalidate();
    }

    public Agente alterarSituacao(UUID id, SituacaoAgente nova) {
        Agente a = buscar(id);
        if (a.getSituacao() == SituacaoAgente.EM_MISSAO) {
            throw new BusinessException("Agente em missão não pode ter a situação alterada");
        }
        a.setSituacao(nova);
        Agente salvo = agentes.save(a);
        cache.invalidate();
        return salvo;
    }
}
