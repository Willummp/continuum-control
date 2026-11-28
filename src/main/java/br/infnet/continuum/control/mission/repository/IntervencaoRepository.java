package br.infnet.continuum.control.mission.repository;

import br.infnet.continuum.control.mission.domain.Intervencao;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface IntervencaoRepository extends JpaRepository<Intervencao, UUID> {
    List<Intervencao> findByMissao_Id(UUID missaoId);
}
