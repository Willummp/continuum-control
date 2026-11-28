package br.infnet.continuum.control.mission.dto;

import br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia;
import br.infnet.continuum.control.mission.domain.ImpactoIntervencao;
import br.infnet.continuum.control.mission.domain.PrioridadeMissao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public final class MissaoRequests {

    private MissaoRequests() {}

    public record CreateMissao(@NotBlank String codigo, @NotBlank String objetivo,
                               @NotNull UUID anomaliaId, String destinoTemporal,
                               @NotNull PrioridadeMissao prioridade) {}

    public record AutorizarReq(String observacao) {}

    public record DesignarReq(@NotNull UUID agenteId) {}

    public record IntervirReq(@NotNull UUID agenteId, @NotBlank String acao, @NotBlank String justificativa,
                              @NotNull ImpactoIntervencao impacto, String resultado) {}

    public record ConcluirReq(@NotBlank String resultado, String resumo,
                              String impactoObservado, SituacaoAnomalia situacaoFinalAnomalia, String observacoes) {}
}
