package br.infnet.continuum.control.anomaly.dto;

import br.infnet.continuum.control.anomaly.domain.RiscoAnomalia;
import br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public final class AnomaliaRequests {

    private AnomaliaRequests() {}

    public record CreateAnomalia(@NotNull UUID eventoId, @NotBlank String divergencia,
                                 @NotNull RiscoAnomalia risco, String origem, String observacoes) {}

    public record SituacaoReq(@NotNull SituacaoAnomalia situacao) {}

    public record RiscoReq(@NotNull RiscoAnomalia risco) {}
}
