package br.infnet.continuum.control.occurrence.dto;

import br.infnet.continuum.control.occurrence.domain.TipoOcorrencia;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record OcorrenciaReq(@NotNull TipoOcorrencia tipo, @NotBlank String descricao, Map<String, Object> dados) {
}
