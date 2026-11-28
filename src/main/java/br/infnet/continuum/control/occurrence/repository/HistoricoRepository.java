package br.infnet.continuum.control.occurrence.repository;

import br.infnet.continuum.control.occurrence.domain.HistoricoAnomaliaDoc;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface HistoricoRepository extends MongoRepository<HistoricoAnomaliaDoc, String> {
    List<HistoricoAnomaliaDoc> findByAnomaliaIdOrderByInstanteAsc(String anomaliaId);
}
