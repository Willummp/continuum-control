package br.infnet.continuum.control.anomaly.controller;

import br.infnet.continuum.control.anomaly.domain.Anomalia;
import br.infnet.continuum.control.anomaly.domain.RiscoAnomalia;
import br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia;
import br.infnet.continuum.control.anomaly.dto.AnomaliaRequests;
import br.infnet.continuum.control.anomaly.service.AnomaliaService;
import br.infnet.continuum.control.occurrence.domain.HistoricoAnomaliaDoc;
import br.infnet.continuum.control.occurrence.repository.HistoricoRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/anomalias")
public class AnomaliaController {

    private final AnomaliaService service;
    private final HistoricoRepository historico;

    public AnomaliaController(AnomaliaService service, HistoricoRepository historico) {
        this.service = service;
        this.historico = historico;
    }

    @GetMapping
    public Page<Anomalia> listar(@RequestParam(required = false) SituacaoAnomalia situacao,
                                 @RequestParam(required = false) RiscoAnomalia risco,
                                 @PageableDefault(size = 20) Pageable pageable) {
        return service.listar(situacao, risco, pageable);
    }

    @GetMapping("/ativas")
    public List<Anomalia> ativas() {
        return service.ativas();
    }

    @GetMapping("/criticas")
    public List<Anomalia> criticas() {
        return service.criticas();
    }

    @GetMapping("/{id}")
    public Anomalia buscar(@PathVariable UUID id) {
        return service.buscar(id);
    }

    @GetMapping("/{id}/historico")
    public List<HistoricoAnomaliaDoc> historico(@PathVariable UUID id) {
        service.buscar(id);
        return historico.findByAnomaliaIdOrderByInstanteAsc(id.toString());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('OPERADOR','SUPERVISOR','ADMINISTRADOR')")
    public ResponseEntity<Anomalia> criar(@Valid @RequestBody AnomaliaRequests.CreateAnomalia req,
                                          Authentication auth) {
        String ator = auth != null ? auth.getName() : "sistema";
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(req, ator));
    }

    @PatchMapping("/{id}/situacao")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Anomalia situacao(@PathVariable UUID id, @Valid @RequestBody AnomaliaRequests.SituacaoReq req,
                             Authentication auth) {
        return service.mudarSituacao(id, req.situacao(), auth != null ? auth.getName() : "sistema");
    }

    @PatchMapping("/{id}/risco")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Anomalia risco(@PathVariable UUID id, @Valid @RequestBody AnomaliaRequests.RiscoReq req,
                          Authentication auth) {
        return service.mudarRisco(id, req.risco(), auth != null ? auth.getName() : "sistema");
    }
}
