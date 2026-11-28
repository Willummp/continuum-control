package br.infnet.continuum.control.mission.controller;

import br.infnet.continuum.control.common.exception.ResourceNotFoundException;
import br.infnet.continuum.control.mission.domain.Encerramento;
import br.infnet.continuum.control.mission.domain.Intervencao;
import br.infnet.continuum.control.mission.domain.Missao;
import br.infnet.continuum.control.mission.domain.SituacaoMissao;
import br.infnet.continuum.control.mission.dto.MissaoRequests;
import br.infnet.continuum.control.mission.repository.EncerramentoRepository;
import br.infnet.continuum.control.mission.repository.IntervencaoRepository;
import br.infnet.continuum.control.mission.service.MissaoService;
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
@RequestMapping("/missoes")
public class MissaoController {

    private final MissaoService service;
    private final IntervencaoRepository intervencoes;
    private final EncerramentoRepository encerramentos;

    public MissaoController(MissaoService service, IntervencaoRepository intervencoes,
                            EncerramentoRepository encerramentos) {
        this.service = service;
        this.intervencoes = intervencoes;
        this.encerramentos = encerramentos;
    }

    @GetMapping
    public Page<Missao> listar(@RequestParam(required = false) SituacaoMissao situacao,
                               @RequestParam(required = false) UUID anomaliaId,
                               @RequestParam(required = false) UUID agenteId,
                               @PageableDefault(size = 20) Pageable pageable) {
        return service.listar(situacao, anomaliaId, agenteId, pageable);
    }

    @GetMapping("/em-execucao")
    public Page<Missao> emExecucao(@PageableDefault(size = 20) Pageable pageable) {
        return service.emExecucao(pageable);
    }

    @GetMapping("/{id}")
    public Missao buscar(@PathVariable UUID id) {
        return service.buscar(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR','OPERADOR')")
    public ResponseEntity<Missao> criar(@Valid @RequestBody MissaoRequests.CreateMissao req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.criar(req, auth != null ? auth.getName() : "sistema"));
    }

    @PostMapping("/{id}/agentes")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao designar(@PathVariable UUID id, @Valid @RequestBody MissaoRequests.DesignarReq req,
                           Authentication auth) {
        return service.designarAgente(id, req.agenteId(), auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/autorizacoes")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao autorizar(@PathVariable UUID id, @Valid @RequestBody MissaoRequests.AutorizarReq req,
                            Authentication auth) {
        return service.autorizar(id, req, auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/iniciar")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao iniciar(@PathVariable UUID id, Authentication auth) {
        return service.iniciar(id, auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/concluir")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao concluir(@PathVariable UUID id, @Valid @RequestBody MissaoRequests.ConcluirReq req,
                           Authentication auth) {
        return service.concluir(id, req, auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/falhar")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao falhar(@PathVariable UUID id, @Valid @RequestBody MissaoRequests.ConcluirReq req,
                         Authentication auth) {
        return service.falhar(id, req, auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/cancelar")
    @PreAuthorize("hasAnyRole('SUPERVISOR','ADMINISTRADOR')")
    public Missao cancelar(@PathVariable UUID id, Authentication auth) {
        return service.cancelar(id, auth != null ? auth.getName() : "sistema");
    }

    @PostMapping("/{id}/intervencoes")
    @PreAuthorize("@missionSecurity.canWrite(#id)")
    public ResponseEntity<Intervencao> intervir(@PathVariable UUID id,
                                                @Valid @RequestBody MissaoRequests.IntervirReq req,
                                                Authentication auth) {
        Intervencao interv = service.intervir(id, req.agenteId(), req.acao(), req.justificativa(),
                req.impacto(), req.resultado(), auth != null ? auth.getName() : "sistema");
        return ResponseEntity.status(HttpStatus.CREATED).body(interv);
    }

    @GetMapping("/{id}/intervencoes")
    public List<Intervencao> intervencoes(@PathVariable UUID id) {
        service.buscar(id);
        return intervencoes.findByMissao_Id(id);
    }

    @GetMapping("/{id}/encerramento")
    public Encerramento encerramento(@PathVariable UUID id) {
        service.buscar(id);
        return encerramentos.findByMissao_Id(id)
                .orElseThrow(() -> new ResourceNotFoundException("Encerramento não encontrado"));
    }
}
