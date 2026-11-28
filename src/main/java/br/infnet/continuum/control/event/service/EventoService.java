package br.infnet.continuum.control.event.service;

import br.infnet.continuum.control.common.exception.ResourceNotFoundException;
import br.infnet.continuum.control.event.domain.EventoHistorico;
import br.infnet.continuum.control.event.domain.ImportanciaEvento;
import br.infnet.continuum.control.event.dto.EventoRequests;
import br.infnet.continuum.control.event.repository.EventoRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.UUID;

@Service
public class EventoService {

    private final EventoRepository eventos;

    public EventoService(EventoRepository eventos) {
        this.eventos = eventos;
    }

    public EventoHistorico criar(EventoRequests.CreateEvento req) {
        return eventos.save(new EventoHistorico(req.titulo(), req.descricao(),
                req.dataEvento(), req.localizacao(), req.importancia()));
    }

    public Page<EventoHistorico> listar(ImportanciaEvento importancia, LocalDate de, LocalDate ate, Pageable pageable) {
        if (importancia != null) return eventos.findByImportancia(importancia, pageable);
        if (de != null && ate != null) return eventos.findByDataEventoBetween(de, ate, pageable);
        return eventos.findAll(pageable);
    }

    public EventoHistorico buscar(UUID id) {
        return eventos.findById(id).orElseThrow(() -> new ResourceNotFoundException("Evento não encontrado"));
    }
}
