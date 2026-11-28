package br.infnet.continuum.control.event.repository;

import br.infnet.continuum.control.event.domain.EventoHistorico;
import br.infnet.continuum.control.event.domain.ImportanciaEvento;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface EventoRepository extends JpaRepository<EventoHistorico, UUID> {
    List<EventoHistorico> findByImportancia(ImportanciaEvento importancia);
    List<EventoHistorico> findByDataEventoBetween(LocalDate de, LocalDate ate);
    Page<EventoHistorico> findByImportancia(ImportanciaEvento importancia, Pageable pageable);
    Page<EventoHistorico> findByDataEventoBetween(LocalDate de, LocalDate ate, Pageable pageable);
}
