package br.infnet.continuum.control.event.dto;

import br.infnet.continuum.control.event.domain.ImportanciaEvento;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public final class EventoRequests {

    private EventoRequests() {}

    public record CreateEvento(@NotBlank String titulo, String descricao,
                               @NotNull LocalDate dataEvento, String localizacao,
                               @NotNull ImportanciaEvento importancia) {}
}
