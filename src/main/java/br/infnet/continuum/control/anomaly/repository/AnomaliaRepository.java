package br.infnet.continuum.control.anomaly.repository;

import br.infnet.continuum.control.anomaly.domain.Anomalia;
import br.infnet.continuum.control.anomaly.domain.RiscoAnomalia;
import br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.UUID;

public interface AnomaliaRepository extends JpaRepository<Anomalia, UUID> {
    List<Anomalia> findBySituacao(SituacaoAnomalia situacao);
    List<Anomalia> findByRisco(RiscoAnomalia risco);
    Page<Anomalia> findBySituacao(SituacaoAnomalia situacao, Pageable pageable);
    Page<Anomalia> findByRisco(RiscoAnomalia risco, Pageable pageable);

    @Query("select a from Anomalia a where a.situacao not in (br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia.ESTABILIZADA, br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia.IRREVERSIVEL)")
    List<Anomalia> findAtivas();

    List<Anomalia> findByRiscoAndSituacaoNot(RiscoAnomalia risco, SituacaoAnomalia situacao);
}
