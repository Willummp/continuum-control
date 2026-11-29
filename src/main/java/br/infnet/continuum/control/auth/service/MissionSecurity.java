package br.infnet.continuum.control.auth.service;

import br.infnet.continuum.control.auth.domain.Perfil;
import br.infnet.continuum.control.auth.repository.UsuarioRepository;
import br.infnet.continuum.control.mission.repository.MissaoRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;

@Component("missionSecurity")
public class MissionSecurity {

    private static final Set<String> CHEFINHOS = Set.of(
            Perfil.SUPERVISOR.authority(),
            Perfil.ADMINISTRADOR.authority(),
            Perfil.OPERADOR.authority());

    private final MissaoRepository missoes;
    private final UsuarioRepository usuarios;

    public MissionSecurity(MissaoRepository missoes, UsuarioRepository usuarios) {
        this.missoes = missoes;
        this.usuarios = usuarios;
    }

    public boolean canWrite(UUID missaoId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return false;
        boolean elevated = auth.getAuthorities().stream()
                .anyMatch(a -> CHEFINHOS.contains(a.getAuthority()));
        if (elevated)
            return true;
        // AGENTE: só se designado para a missão
        return usuarios.findByUsername(auth.getName())
                .map(u -> {
                    if (u.getAgente() == null)
                        return false;
                    return missoes.findById(missaoId)
                            .map(m -> m.getAgentes().stream()
                                    .anyMatch(a -> a.getId().equals(u.getAgente().getId())))
                            .orElse(false);
                }).orElse(false);
    }
}
