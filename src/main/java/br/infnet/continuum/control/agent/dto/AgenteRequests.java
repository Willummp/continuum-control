package br.infnet.continuum.control.agent.dto;

import br.infnet.continuum.control.agent.domain.SituacaoAgente;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class AgenteRequests {

    private AgenteRequests() {}

    public record CreateAgente(@NotBlank String nome, @NotBlank String codinome,
                               @NotBlank String especialidade) {}

    public record UpdateAgente(String nome, String especialidade) {}

    public record AlterarSituacaoReq(@NotNull SituacaoAgente situacao) {}
}
