package br.infnet.continuum.control.occurrence.repository;

import br.infnet.continuum.control.occurrence.domain.OcorrenciaDoc;
import br.infnet.continuum.control.occurrence.domain.TipoOcorrencia;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface OcorrenciaRepository extends MongoRepository<OcorrenciaDoc, String> {
    List<OcorrenciaDoc> findByMissaoId(String missaoId);
    List<OcorrenciaDoc> findByMissaoIdAndTipo(String missaoId, TipoOcorrencia tipo);
}
