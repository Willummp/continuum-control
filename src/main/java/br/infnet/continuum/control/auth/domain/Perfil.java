package br.infnet.continuum.control.auth.domain;

public enum Perfil {
    OPERADOR,
    AGENTE,
    SUPERVISOR,
    ADMINISTRADOR;

    public String authority() {
        return "ROLE_" + name();
    }
}
