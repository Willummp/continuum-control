package br.infnet.continuum.control.occurrence.controller;

import br.infnet.continuum.control.occurrence.domain.OcorrenciaDoc;
import br.infnet.continuum.control.occurrence.domain.TipoOcorrencia;
import br.infnet.continuum.control.occurrence.dto.OcorrenciaReq;
import br.infnet.continuum.control.occurrence.service.OcorrenciaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/missoes/{missaoId}/ocorrencias")
public class OcorrenciaController {

    private final OcorrenciaService service;

    public OcorrenciaController(OcorrenciaService service) {
        this.service = service;
    }

    @GetMapping
    public List<OcorrenciaDoc> listar(@PathVariable UUID missaoId,
                                      @RequestParam(required = false) TipoOcorrencia tipo) {
        return service.listar(missaoId, tipo);
    }

    @PostMapping
    @PreAuthorize("@missionSecurity.canWrite(#missaoId)")
    public ResponseEntity<OcorrenciaDoc> registrar(@PathVariable UUID missaoId,
                                                   @Valid @RequestBody OcorrenciaReq req,
                                                   Authentication auth) {
        OcorrenciaDoc doc = service.registrar(missaoId, req.tipo(), req.descricao(), req.dados(),
                auth != null ? auth.getName() : "sistema");
        return ResponseEntity.status(HttpStatus.CREATED).body(doc);
    }
}
