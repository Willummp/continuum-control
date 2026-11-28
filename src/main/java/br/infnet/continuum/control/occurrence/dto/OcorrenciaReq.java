package br.infnet.continuum.control.occurrence.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.Map;

public record OcorrenciaReq(@NotBlank String tipo, @NotBlank String descricao, Map<String, Object> dados) {
}
