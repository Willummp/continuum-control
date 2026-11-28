package br.infnet.continuum.control.agent.repository;

import br.infnet.continuum.control.agent.domain.Agente;
import br.infnet.continuum.control.agent.domain.SituacaoAgente;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface AgenteRepository extends JpaRepository<Agente, UUID> {
    List<Agente> findBySituacao(SituacaoAgente situacao);
    List<Agente> findByEspecialidadeIgnoreCase(String especialidade);
    Page<Agente> findBySituacao(SituacaoAgente situacao, Pageable pageable);
    Page<Agente> findByEspecialidadeIgnoreCase(String especialidade, Pageable pageable);
}
