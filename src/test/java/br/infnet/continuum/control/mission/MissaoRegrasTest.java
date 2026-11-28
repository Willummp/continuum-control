package br.infnet.continuum.control.mission;

import br.infnet.continuum.control.TestcontainersConfiguration;
import br.infnet.continuum.control.agent.domain.Agente;
import br.infnet.continuum.control.agent.repository.AgenteRepository;
import br.infnet.continuum.control.agent.service.AgenteService;
import br.infnet.continuum.control.agent.domain.SituacaoAgente;
import br.infnet.continuum.control.anomaly.domain.Anomalia;
import br.infnet.continuum.control.anomaly.repository.AnomaliaRepository;
import br.infnet.continuum.control.anomaly.domain.RiscoAnomalia;
import br.infnet.continuum.control.anomaly.domain.SituacaoAnomalia;
import br.infnet.continuum.control.common.exception.BusinessException;
import br.infnet.continuum.control.event.domain.EventoHistorico;
import br.infnet.continuum.control.event.repository.EventoRepository;
import br.infnet.continuum.control.event.domain.ImportanciaEvento;
import br.infnet.continuum.control.mission.domain.ImpactoIntervencao;
import br.infnet.continuum.control.mission.domain.Missao;
import br.infnet.continuum.control.mission.domain.PrioridadeMissao;
import br.infnet.continuum.control.mission.domain.SituacaoMissao;
import br.infnet.continuum.control.mission.dto.MissaoRequests;
import br.infnet.continuum.control.mission.repository.AutorizacaoRepository;
import br.infnet.continuum.control.mission.repository.EncerramentoRepository;
import br.infnet.continuum.control.mission.repository.IntervencaoRepository;
import br.infnet.continuum.control.mission.repository.MissaoRepository;
import br.infnet.continuum.control.mission.service.MissaoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class MissaoRegrasTest {

    @Autowired MissaoService missoes;
    @Autowired AgenteService agenteService;
    @Autowired MissaoRepository missaoRepo;
    @Autowired AgenteRepository agentes;
    @Autowired EventoRepository eventos;
    @Autowired AnomaliaRepository anomalias;
    @Autowired AutorizacaoRepository autorizacoes;
    @Autowired IntervencaoRepository intervencoesRepo;
    @Autowired EncerramentoRepository encerramentos;
    @Autowired br.infnet.continuum.control.auth.repository.UsuarioRepository usuariosRepo;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    EventoHistorico evento;
    Agente agente;

    @BeforeEach
    void setup() {
        jdbc.execute("DELETE FROM missao_agentes");
        encerramentos.deleteAll();
        intervencoesRepo.deleteAll();
        autorizacoes.deleteAll();
        missaoRepo.deleteAll();
        usuariosRepo.deleteAll();
        anomalias.deleteAll();
        eventos.deleteAll();
        agentes.deleteAll();
        evento = eventos.save(new EventoHistorico("Evento T", "Desc",
                LocalDate.of(2000, 1, 1), "Local", ImportanciaEvento.ALTA));
        agente = agentes.save(new Agente("Nome", "COD-" + UUID.randomUUID(), "Campo"));
    }

    @Test
    void naoIniciaSemAgente() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C1", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        assertThrows(BusinessException.class, () -> missoes.iniciar(m.getId(), "teste"));
    }

    @Test
    void emergenciaExigeAutorizacao() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C2", "obj", an.getId(), "2000", PrioridadeMissao.EMERGENCIA), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        assertThrows(BusinessException.class, () -> missoes.iniciar(m.getId(), "teste"));
        missoes.autorizar(m.getId(), new MissaoRequests.AutorizarReq("ok"), "teste");
        Missao iniciada = missoes.iniciar(m.getId(), "teste");
        assertEquals(SituacaoMissao.EM_EXECUCAO, iniciada.getSituacao());
    }

    @Test
    void criticaExigeAutorizacao() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.CRITICO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C3", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        assertThrows(BusinessException.class, () -> missoes.iniciar(m.getId(), "teste"));
    }

    @Test
    void irreversivelNaoRecebeMissao() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.ALTO));
        an.setSituacao(SituacaoAnomalia.IRREVERSIVEL);
        anomalias.save(an);
        assertThrows(BusinessException.class,
                () -> missoes.criar(new MissaoRequests.CreateMissao("C4", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste"));
    }

    @Test
    void agenteIndisponivelNaoDesigna() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C5", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        agente.setSituacao(SituacaoAgente.SUSPENSO);
        agentes.save(agente);
        assertThrows(BusinessException.class, () -> missoes.designarAgente(m.getId(), agente.getId()));
    }

    @Test
    void iniciarMoveAgenteEAnomalia() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        an.setSituacao(SituacaoAnomalia.CONFIRMADA);
        anomalias.save(an);
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C6", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        missoes.iniciar(m.getId(), "teste");
        assertEquals(SituacaoAgente.EM_MISSAO, agentes.findById(agente.getId()).orElseThrow().getSituacao());
        assertEquals(SituacaoAnomalia.EM_CORRECAO, anomalias.findById(an.getId()).orElseThrow().getSituacao());
    }

    @Test
    void falhaNaoResolveAnomalia() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.ALTO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C7", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        missoes.iniciar(m.getId(), "teste");
        missoes.falhar(m.getId(), new MissaoRequests.ConcluirReq("falhou", "res", "imp", null, "obs"), "teste");
        SituacaoAnomalia sit = anomalias.findById(an.getId()).orElseThrow().getSituacao();
        assertNotEquals(SituacaoAnomalia.ESTABILIZADA, sit);
        assertEquals(SituacaoAgente.DISPONIVEL, agentes.findById(agente.getId()).orElseThrow().getSituacao());
    }

    @Test
    void intervencaoSoEmExecucao() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C8", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        assertThrows(BusinessException.class, () -> missoes.intervir(m.getId(), agente.getId(),
                "acao", "just", ImpactoIntervencao.MINIMO, "res", "teste"));
    }

    @Test
    void concluirRegistraEncerramento() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        an.setSituacao(SituacaoAnomalia.CONFIRMADA);
        anomalias.save(an);
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C9", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        missoes.iniciar(m.getId(), "teste");
        missoes.concluir(m.getId(), new MissaoRequests.ConcluirReq(
                "sucesso", "resumo", "impacto", SituacaoAnomalia.ESTABILIZADA, "obs"), "teste");
        assertEquals(SituacaoMissao.CONCLUIDA, missaoRepo.findById(m.getId()).orElseThrow().getSituacao());
        assertTrue(encerramentos.findByMissao_Id(m.getId()).isPresent());
        assertEquals(SituacaoAnomalia.ESTABILIZADA, anomalias.findById(an.getId()).orElseThrow().getSituacao());
    }

    @Test
    void agenteEmMissaoNaoMudaSituacao() {
        Anomalia an = anomalias.save(new Anomalia(evento, "div", RiscoAnomalia.BAIXO));
        Missao m = missoes.criar(new MissaoRequests.CreateMissao("C10", "obj", an.getId(), "2000", PrioridadeMissao.NORMAL), "teste");
        missoes.designarAgente(m.getId(), agente.getId());
        missoes.iniciar(m.getId(), "teste");
        assertThrows(BusinessException.class,
                () -> agenteService.alterarSituacao(agente.getId(), SituacaoAgente.SUSPENSO));
    }
}
