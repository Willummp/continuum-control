import { api, getApiBase, setApiBase, setTokenProvider, setUnauthorizedHandler, subscribe, getActive, getEntries } from './api.js';
import {
  icon, escapeHtml, badge, formatDate, formatDateOnly, formatJson,
  openModal, closeModal, confirmDialog, toast, initRequestUI
} from './ui.js';

const TOKEN_KEY = 'cc_token';
const USER_KEY = 'cc_username';
const PROFILE_KEY = 'cc_profile';

const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  username: localStorage.getItem(USER_KEY) || '',
  profile: localStorage.getItem(PROFILE_KEY) || '',
  view: 'dashboard',
  apiOnline: null,
  health: null,
  cache: { agents: null, events: null, anomalies: null, missions: null, dashboard: null, stability: null, occurrences: null },
  counts: { agents: null, events: null, anomalies: null, missions: null },
  filters: {
    agentSearch: '', agentSituation: '',
    eventSearch: '', eventImportance: '',
    anomalySearch: '', anomalySituation: '', anomalyRisk: '',
    missionSearch: '', missionSituation: ''
  },
  occurrenceMissionId: ''
};

let healthTimer = null;

const FILTER_KEYS = {
  'agent-search': 'agentSearch',
  'agent-situation': 'agentSituation',
  'event-search': 'eventSearch',
  'event-importance': 'eventImportance',
  'anomaly-search': 'anomalySearch',
  'anomaly-situation': 'anomalySituation',
  'anomaly-risk': 'anomalyRisk',
  'mission-search': 'missionSearch',
  'mission-situation': 'missionSituation'
};

const OCCURRENCE_TYPES = [
  ['OBSERVACAO_HISTORICA', 'Observação histórica'],
  ['ALTERACAO_DETECTADA', 'Alteração detectada'],
  ['EVIDENCIA_TEMPORAL', 'Evidência temporal'],
  ['DISTORSAO_TEMPORAL', 'Distorção temporal'],
  ['ENCONTRO_INESPERADO', 'Encontro inesperado'],
  ['INCIDENTE_OPERACIONAL', 'Incidente operacional']
];

const TIPO_EVENTO = {
  ANOMALIA_DETECTADA: 'Anomalia detectada',
  MUDANCA_SITUACAO: 'Mudança de situação',
  MUDANCA_RISCO: 'Mudança de risco',
  MISSAO_CRIADA: 'Missão criada',
  AGENTE_DESIGNADO: 'Agente designado',
  AUTORIZACAO: 'Autorização',
  MISSAO_INICIADA: 'Missão iniciada',
  MISSAO_CONCLUIDA: 'Missão concluída',
  MISSAO_FALHOU: 'Missão falhou',
  MISSAO_CANCELADA: 'Missão cancelada',
  INTERVENCAO: 'Intervenção',
  OCORRENCIA: 'Ocorrência'
};

const SITUACOES_AGENTE = ['DISPONIVEL', 'EM_MISSAO', 'SUSPENSO', 'INATIVO'];
const SITUACOES_ANOMALIA = ['DETECTADA', 'EM_ANALISE', 'CONFIRMADA', 'EM_CORRECAO', 'ESTABILIZADA', 'IRREVERSIVEL'];
const RISCOS_ANOMALIA = ['BAIXO', 'MODERADO', 'ALTO', 'CRITICO'];
const IMPORTANCIAS_EVENTO = ['BAIXA', 'MODERADA', 'ALTA', 'CRITICA'];
const PRIORIDADES_MISSAO = ['BAIXA', 'NORMAL', 'ALTA', 'EMERGENCIA'];
const SITUACOES_MISSAO = ['PLANEJADA', 'AUTORIZADA', 'EM_EXECUCAO', 'CONCLUIDA', 'CANCELADA', 'FALHOU'];
const IMPACTOS_INTERVENCAO = ['MINIMO', 'CONTROLADO', 'SIGNIFICATIVO', 'SEVERO'];

const DEMO_PASSWORD = 'continuum123';
const DEMO_ACCOUNTS = [
  { username: 'admin', perfil: 'ADMINISTRADOR', nome: 'Iris Chen', codinome: 'CRONOS-03' },
  { username: 'supervisor', perfil: 'SUPERVISOR' },
  { username: 'operador', perfil: 'OPERADOR' },
  { username: 'agente1', perfil: 'AGENTE', nome: 'Elena Voss', codinome: 'CRONOS-01' },
  { username: 'agente2', perfil: 'AGENTE', nome: 'Marcus Reed', codinome: 'CRONOS-02' }
];

setTokenProvider(() => state.token);
setUnauthorizedHandler(() => {
  if (!state.token) return;
  clearSession();
  toast('Token inválido, expirado ou revogado. Faça login novamente.', 'warning', 'Sessão encerrada');
  render();
});

initRequestUI();

subscribe(() => {
  const active = getActive();
  if (active && !active.pending) {
    state.apiOnline = active.status !== 'network';
    updateApiStatus();
  }
});

document.addEventListener('click', async (event) => {
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    event.preventDefault();
    navigate(nav.dataset.nav);
    return;
  }

  const demo = event.target.closest('[data-demo]');
  if (demo) {
    const username = document.getElementById('login-username');
    const password = document.getElementById('login-password');
    if (username) username.value = demo.dataset.demo;
    if (password) password.value = 'continuum123';
    return;
  }

  const switchUserEl = event.target.closest('[data-switch-user]');
  if (switchUserEl) {
    event.preventDefault();
    await switchUser(switchUserEl.dataset.switchUser);
    return;
  }

  const retry = event.target.closest('[data-retry]');
  if (retry) {
    renderMain();
    return;
  }

  const actionEl = event.target.closest('[data-action]');
  if (!actionEl) return;
  event.preventDefault();
  await handleAction(actionEl.dataset.action, actionEl);
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('#login-form');
  if (!form) return;
  event.preventDefault();
  await login(form);
});

document.addEventListener('input', (event) => {
  const el = event.target.closest('[data-filter]');
  if (!el) return;
  const key = FILTER_KEYS[el.dataset.filter];
  if (!key) return;
  state.filters[key] = el.value;
  updateCurrentTable();
});

document.addEventListener('change', async (event) => {
  const filter = event.target.closest('[data-filter]');
  if (filter) {
    const key = FILTER_KEYS[filter.dataset.filter];
    if (key) {
      state.filters[key] = filter.value;
      updateCurrentTable();
    }
    return;
  }

  const occurrenceSelect = event.target.closest('[data-select="occurrence-mission"]');
  if (occurrenceSelect) {
    state.occurrenceMissionId = occurrenceSelect.value;
    await loadOccurrencesFor(state.occurrenceMissionId);
  }
});

document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
  document.body.classList.remove('sidebar-open');
});

render();

/* ---------------- Session / login ---------------- */

function clearSession() {
  state.token = '';
  state.username = '';
  state.profile = '';
  state.apiOnline = null;
  state.health = null;
  stopHealthPolling();
  state.cache = { agents: null, events: null, anomalies: null, missions: null, dashboard: null, stability: null, occurrences: null };
  state.counts = { agents: null, events: null, anomalies: null, missions: null };
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(PROFILE_KEY);
}

async function login(form) {
  const username = form.username.value.trim();
  const password = form.password.value;
  const errorEl = document.getElementById('login-error');
  if (errorEl) errorEl.textContent = '';

  try {
    const data = await api('POST', '/auth/login', { username, password });
    applySession(data);
    state.view = 'dashboard';
    render();
    toast(`Bem-vindo, ${state.username}.`, 'success', 'Login realizado');
  } catch (err) {
    if (errorEl) errorEl.textContent = err.message || 'Não foi possível entrar.';
  }
}

function applySession(data) {
  state.token = data.token;
  state.username = data.username;
  state.profile = data.perfil;
  localStorage.setItem(TOKEN_KEY, state.token);
  localStorage.setItem(USER_KEY, state.username);
  localStorage.setItem(PROFILE_KEY, state.profile);
}

async function logout() {
  try {
    await api('POST', '/auth/logout');
  } catch {
    // mesmo que o logout falhe, a sessão local é encerrada
  }
  clearSession();
  render();
  toast('Sessão encerrada.', 'info');
}

/* ---------------- Sessão / token ---------------- */

function decodeJwt(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded).split('').map((ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function tokenExpiry(payload) {
  if (!payload || !payload.exp) return null;
  const date = new Date(payload.exp * 1000);
  return { date, expired: date.getTime() <= Date.now() };
}

function tokenSectionHtml() {
  const payload = decodeJwt(state.token);
  const expiry = tokenExpiry(payload);
  const badge = expiry
    ? (expiry.expired
        ? '<span class="badge badge-danger">expirado</span>'
        : '<span class="badge badge-success">válido</span>')
    : '';
  const when = expiry ? `<span>expira em ${escapeHtml(formatDate(expiry.date.toISOString()))}</span>` : '';
  return `
    <details class="token-details">
      <summary>Token da sessão</summary>
      <pre class="code-block token-block">${escapeHtml(state.token)}</pre>
      <div class="token-meta">
        <span>${escapeHtml(payload?.sub || state.username)} · ${escapeHtml(profileLabel(payload?.perfil || state.profile))}</span>
        ${when}
        ${badge}
        <button type="button" class="copy-btn" data-action="copy-token">${icon('copy', 12)} copiar</button>
      </div>
    </details>`;
}

async function copyToken() {
  try {
    await navigator.clipboard.writeText(state.token);
    toast('Token copiado.', 'success');
  } catch {
    toast('Não foi possível copiar o token.', 'danger');
  }
}

function openTokenLogin() {
  openModal({
    title: 'Entrar com token',
    subtitle: 'Cole um JWT emitido por /auth/login',
    submitLabel: 'Entrar',
    body: `
      <div class="field">
        <label for="f-token">Token JWT</label>
        <textarea id="f-token" name="token" rows="4" placeholder="eyJhbGciOi..."></textarea>
        <span class="hint mt-16">Se o token estiver inválido, expirado ou revogado (ex.: após logout), o backend responde 401 e a sessão é encerrada.</span>
      </div>`,
    onSubmit: async (fd) => {
      const token = String(fd.get('token') || '').trim();
      if (!token) throw new Error('Informe o token.');
      const payload = decodeJwt(token);
      if (!payload || !payload.sub) throw new Error('Token inválido: não foi possível ler o payload.');
      applySession({ token, username: payload.sub, perfil: payload.perfil || '' });
      state.view = 'dashboard';
      render();
      toast('Sessão iniciada a partir do token.', 'success', 'Token aplicado');
    }
  });
}

function openProfileSwitcher() {
  const rows = DEMO_ACCOUNTS.map((acc) => {
    const active = acc.username === state.username;
    const agent = acc.nome
      ? `${escapeHtml(acc.nome)}${acc.codinome ? ` (${escapeHtml(acc.codinome)})` : ''} · `
      : '';
    return `
      <button type="button" class="profile-option ${active ? 'active' : ''}" data-switch-user="${escapeHtml(acc.username)}" ${active ? 'disabled' : ''}>
        <span class="avatar">${escapeHtml(initials(acc.nome || acc.username))}</span>
        <span class="profile-option-meta">
          <strong>${escapeHtml(acc.username)}</strong>
          <span class="profile-option-sub">${agent}<span class="profile-option-role">${escapeHtml(profileLabel(acc.perfil))}</span></span>
        </span>
        ${active ? '<span class="badge badge-info">atual</span>' : `<span class="profile-option-go">${icon('chevronRight', 16)}</span>`}
      </button>`;
  }).join('');
  openModal({
    title: 'Trocar perfil',
    subtitle: 'Entrar como outra conta de demonstração',
    body: `<div class="profile-options">${rows}</div>${state.token ? tokenSectionHtml() : ''}
      <button class="btn btn-ghost" type="button" data-action="token-login" style="width:100%;margin-top:12px">${icon('lock', 15)} Entrar com token</button>
      <p class="hint" style="margin-top:12px">Senha de demonstração: <span class="mono">continuum123</span>.</p>`
  });
}

async function switchUser(username) {
  const account = DEMO_ACCOUNTS.find((acc) => acc.username === username);
  if (!account || username === state.username) {
    closeModal();
    return;
  }
  try {
    const data = await api('POST', '/auth/login', { username, password: DEMO_PASSWORD });
    applySession(data);
    closeModal();
    state.view = 'dashboard';
    render();
    toast(`Agora você é ${data.username} (${profileLabel(data.perfil)}).`, 'success', 'Perfil alterado');
  } catch (err) {
    toast(err.message || 'Não foi possível trocar de perfil.', 'danger');
  }
}

/* ---------------- Render shell ---------------- */

function render() {
  if (!state.token) {
    renderLogin();
    return;
  }
  document.getElementById('login-screen').innerHTML = '';
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('shell').classList.remove('hidden');
  renderTopbar();
  renderSidebar();
  renderMain();
  startHealthPolling();
}

function renderLogin() {
  document.getElementById('shell').classList.add('hidden');
  const screen = document.getElementById('login-screen');
  screen.classList.remove('hidden');
  screen.innerHTML = `
    <div class="login-screen">
      <div class="login-brand">
        <div class="brand-mark">${icon('activity', 34)}</div>
        <h1 class="brand-title">Continuum<br><span>Control</span></h1>
        <p class="brand-sub">Centralize o estado operacional da linha temporal: eventos monitorados, anomalias, agentes, missões e o índice de estabilidade.</p>
        <div class="brand-points">
          <div class="brand-point">${icon('shield', 17)}<span>Autenticação JWT com perfis e regra por recurso.</span></div>
          <div class="brand-point">${icon('database', 17)}<span>PostgreSQL para o domínio, MongoDB para ocorrências e histórico, Redis para cache.</span></div>
          <div class="brand-point">${icon('activity', 17)}<span>Visão operacional e Índice de Estabilidade Temporal de 0 a 100.</span></div>
        </div>
      </div>
      <div class="login-card">
        <h2>Acessar a autoridade</h2>
        <p>Use uma conta da Continuum Authority para continuar.</p>
        <form id="login-form" class="login-form">
          <div class="field">
            <label for="login-username">Usuário</label>
            <input id="login-username" name="username" autocomplete="username" placeholder="admin" required>
          </div>
          <div class="field">
            <label for="login-password">Senha</label>
            <input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="continuum123" required>
          </div>
          <button class="btn btn-primary" type="submit" style="width:100%;padding:12px">${icon('lock', 16)} Entrar</button>
          <div class="login-error" id="login-error"></div>
        </form>
        <button class="btn btn-ghost" type="button" data-action="token-login" style="width:100%;margin-top:10px">${icon('lock', 15)} Entrar com token</button>
        <div class="demo-users">
          <div class="demo-users-label">Contas de demonstração</div>
          <div class="demo-chips">
            <button type="button" class="demo-chip" data-demo="admin">admin</button>
            <button type="button" class="demo-chip" data-demo="supervisor">supervisor</button>
            <button type="button" class="demo-chip" data-demo="operador">operador</button>
            <button type="button" class="demo-chip" data-demo="agente1">agente1</button>
          </div>
        </div>
        <div class="login-footer">
          <span>API: <span class="mono">${escapeHtml(getApiBase())}</span></span>
          <button type="button" data-action="open-settings">Configurar API</button>
        </div>
      </div>
    </div>`;
}

function renderTopbar() {
  const initial = initials(state.username || '?');
  document.getElementById('topbar').innerHTML = `
    <div class="topbar-inner">
      <div class="topbar-left">
        <button class="icon-btn mobile-menu-btn" type="button" data-action="toggle-sidebar" title="Menu">${icon('menu', 18)}</button>
        <a class="logo" href="#" data-nav="dashboard">
          <span class="logo-mark">${icon('activity', 20)}</span>
          <span class="logo-text"><strong>CONTINUUM</strong><small>Control</small></span>
        </a>
        <span class="api-pill" id="api-status" title="${escapeHtml(getApiBase())}">
          <span class="status-dot"></span>
          <span id="api-status-label">Verificando…</span>
        </span>
      </div>
      <div class="topbar-right">
        <button class="icon-btn" type="button" data-request-action="open-history" title="Histórico de requisições">
          ${icon('clock', 18)}
          <span id="history-badge" class="badge-count history-badge hidden">0</span>
        </button>
        <button class="icon-btn" type="button" data-action="open-settings" title="Configurações">${icon('settings', 18)}</button>
        <button class="user-chip" type="button" data-action="switch-profile" title="Trocar perfil">
          <span class="avatar">${escapeHtml(initial)}</span>
          <span class="user-meta"><strong>${escapeHtml(state.username)}</strong><small>${escapeHtml(profileLabel(state.profile))}</small></span>
        </button>
        <button class="icon-btn" type="button" data-action="logout" title="Sair">${icon('logout', 18)}</button>
      </div>
    </div>`;
  updateApiStatus();
}

function renderSidebar() {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'agents', label: 'Agentes', icon: 'users', count: state.counts.agents },
    { id: 'events', label: 'Eventos', icon: 'calendar', count: state.counts.events },
    { id: 'anomalies', label: 'Anomalias', icon: 'alert', count: state.counts.anomalies },
    { id: 'missions', label: 'Missões', icon: 'target', count: state.counts.missions },
    { id: 'occurrences', label: 'Ocorrências', icon: 'file' },
    { id: 'stability', label: 'Estabilidade', icon: 'activity' }
  ];
  document.getElementById('sidebar').innerHTML = `
    <div class="sidebar-inner">
      <div class="nav-group">
        <div class="nav-label">Operação</div>
        ${items.map((item) => `
          <button class="nav-item ${state.view === item.id ? 'active' : ''}" type="button" data-nav="${item.id}">
            <span class="nav-icon">${icon(item.icon, 18)}</span>
            <span class="nav-label-text">${escapeHtml(item.label)}</span>
            ${item.count != null ? `<span class="nav-count">${escapeHtml(item.count)}</span>` : ''}
          </button>`).join('')}
      </div>
      <div class="sidebar-footer">
        <button class="sidebar-request-btn" type="button" data-request-action="open-history" title="Ver últimas requisições">
          ${icon('clock', 15)}
          <span>Últimas requisições</span>
          <span class="nav-count history-badge ${getEntries().length === 0 ? 'hidden' : ''}">${getEntries().length > 99 ? '99+' : getEntries().length}</span>
        </button>
        <span>Continuum Authority</span>
        <span class="version">v0.0.1 · ${escapeHtml(getApiBase())}</span>
      </div>
    </div>`;
}

function updateApiStatus() {
  const pill = document.getElementById('api-status');
  if (!pill) return;
  const dot = pill.querySelector('.status-dot');
  const label = document.getElementById('api-status-label');
  const health = state.health;
  let tone = 'online';
  let text = 'API operacional';
  if (health === 'OFFLINE') {
    tone = 'offline';
    text = 'API offline';
  } else if (health && health !== 'UP') {
    tone = 'warning';
    text = 'API degradada';
  } else if (!health) {
    tone = state.apiOnline === false ? 'offline' : 'online';
    text = state.apiOnline === false ? 'API offline' : 'Verificando…';
  }
  if (dot) dot.className = `status-dot ${tone}`;
  if (label) label.textContent = text;
  pill.title = `${text} · ${getApiBase()}`;
}

async function refreshHealth() {
  try {
    const res = await fetch(`${getApiBase()}/actuator/health`, { headers: { Accept: 'application/json' } });
    const data = await res.json().catch(() => null);
    const status = data?.status;
    state.health = status || (res.ok ? 'UP' : 'DOWN');
  } catch {
    state.health = 'OFFLINE';
  }
  updateApiStatus();
}

function startHealthPolling() {
  refreshHealth();
  if (healthTimer) return;
  healthTimer = setInterval(refreshHealth, 30000);
}

function stopHealthPolling() {
  if (!healthTimer) return;
  clearInterval(healthTimer);
  healthTimer = null;
}

function navigate(view) {
  state.view = view;
  document.body.classList.remove('sidebar-open');
  renderSidebar();
  renderMain();
}

function renderMain() {
  if (!state.token) return;
  if (state.view === 'dashboard') loadDashboard();
  else if (state.view === 'agents') loadAgents();
  else if (state.view === 'events') loadEvents();
  else if (state.view === 'anomalies') loadAnomalies();
  else if (state.view === 'missions') loadMissions();
  else if (state.view === 'occurrences') loadOccurrencesView();
  else if (state.view === 'stability') loadStability();
}

async function refreshCurrentView() {
  if (state.view === 'dashboard') return loadDashboard();
  if (state.view === 'agents') return loadAgents();
  if (state.view === 'events') return loadEvents();
  if (state.view === 'anomalies') return loadAnomalies();
  if (state.view === 'missions') return loadMissions();
  if (state.view === 'occurrences') return loadOccurrencesView();
  if (state.view === 'stability') return loadStability();
}

/* ---------------- Loaders ---------------- */

async function loadDashboard() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const [overview, stability, missions, anomalies, agents] = await Promise.all([
      api('GET', '/ops/overview'),
      api('GET', '/stability'),
      api('GET', '/missoes?size=8&sort=createdAt,desc'),
      api('GET', '/anomalias?size=8'),
      api('GET', '/agentes?size=8')
    ]);
    state.cache.dashboard = {
      overview, stability,
      missions: missions.content || [],
      anomalies: anomalies.content || [],
      agents: agents.content || []
    };
    state.counts = {
      agents: agents.totalElements ?? null,
      events: state.counts.events,
      anomalies: anomalies.totalElements ?? null,
      missions: missions.totalElements ?? null
    };
    if (state.view === 'dashboard') {
      renderSidebar();
      renderDashboardView();
    }
  } catch (err) {
    if (state.view === 'dashboard') main.innerHTML = errorView(err);
  }
}

async function loadAgents() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const page = await api('GET', '/agentes?size=100');
    state.cache.agents = page.content || [];
    state.counts.agents = page.totalElements ?? state.cache.agents.length;
    if (state.view === 'agents') {
      renderSidebar();
      renderAgentsView();
    }
  } catch (err) {
    if (state.view === 'agents') main.innerHTML = errorView(err);
  }
}

async function loadEvents() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const page = await api('GET', '/eventos?size=100');
    state.cache.events = page.content || [];
    state.counts.events = page.totalElements ?? state.cache.events.length;
    if (state.view === 'events') {
      renderSidebar();
      renderEventsView();
    }
  } catch (err) {
    if (state.view === 'events') main.innerHTML = errorView(err);
  }
}

async function loadAnomalies() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const page = await api('GET', '/anomalias?size=100');
    state.cache.anomalies = page.content || [];
    state.counts.anomalies = page.totalElements ?? state.cache.anomalies.length;
    if (state.view === 'anomalies') {
      renderSidebar();
      renderAnomaliesView();
    }
  } catch (err) {
    if (state.view === 'anomalies') main.innerHTML = errorView(err);
  }
}

async function loadMissions() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const page = await api('GET', '/missoes?size=100');
    state.cache.missions = page.content || [];
    state.counts.missions = page.totalElements ?? state.cache.missions.length;
    if (state.view === 'missions') {
      renderSidebar();
      renderMissionsView();
    }
  } catch (err) {
    if (state.view === 'missions') main.innerHTML = errorView(err);
  }
}

async function loadStability() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const [overview, stability] = await Promise.all([
      api('GET', '/ops/overview'),
      api('GET', '/stability')
    ]);
    state.cache.stability = { overview, stability };
    if (state.view === 'stability') renderStabilityView();
  } catch (err) {
    if (state.view === 'stability') main.innerHTML = errorView(err);
  }
}

async function loadOccurrencesView() {
  const main = document.getElementById('main');
  main.innerHTML = pageLoading();
  try {
    const page = await api('GET', '/missoes?size=100');
    const missions = page.content || [];
    state.cache.missions = missions;
    state.counts.missions = page.totalElements ?? missions.length;

    if (!state.occurrenceMissionId || !missions.some((m) => m.id === state.occurrenceMissionId)) {
      const executing = missions.find((m) => m.situacao === 'EM_EXECUCAO');
      state.occurrenceMissionId = executing?.id || missions[0]?.id || '';
    }

    if (state.view === 'occurrences') {
      renderSidebar();
      renderOccurrencesView();
      if (state.occurrenceMissionId) await loadOccurrencesFor(state.occurrenceMissionId);
    }
  } catch (err) {
    if (state.view === 'occurrences') main.innerHTML = errorView(err);
  }
}

async function loadOccurrencesFor(missionId) {
  if (!missionId) return;
  try {
    const list = await api('GET', `/missoes/${missionId}/ocorrencias`);
    state.cache.occurrences = Array.isArray(list) ? list : [];
    if (state.view === 'occurrences') renderOccurrencesList();
  } catch (err) {
    toast(err.message || 'Não foi possível carregar as ocorrências.', 'danger');
  }
}

/* ---------------- Dashboard ---------------- */

function renderDashboardView() {
  const d = state.cache.dashboard;
  if (!d) return;
  const overview = d.overview || {};
  const stability = d.stability || {};
  const index = Number(stability.indice ?? 0);
  const factors = stability.fatores || {};
  const main = document.getElementById('main');

  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Visão geral', 'Estado atual da Continuum Authority', `
        <button class="btn" type="button" data-action="new-event">${icon('plus', 15)} Evento</button>
        <button class="btn" type="button" data-action="new-anomaly">${icon('alert', 15)} Anomalia</button>
        <button class="btn btn-primary" type="button" data-action="new-mission">${icon('target', 15)} Missão</button>
      `)}

      <div class="grid grid-2">
        <div class="card gauge-card">
          ${gaugeHtml(index)}
          <div>
            <div class="card-title">Estabilidade Temporal</div>
            <p class="card-subtitle" style="margin-bottom:14px">100 = estável · 0 = grave instabilidade</p>
            <div class="gauge-factors">${factorRows(factors)}</div>
          </div>
        </div>

        <div class="grid grid-2">
          ${statCard('users', 'success', overview.agentesDisponiveis ?? 0, 'Agentes disponíveis', `${overview.agentesEmMissao ?? 0} em missão`)}
          ${statCard('target', 'warning', overview.missoesEmExecucao ?? 0, 'Missões em execução', 'Operações em andamento')}
          ${statCard('alert', 'indigo', overview.anomaliasAtivas ?? 0, 'Anomalias ativas', 'Aguardando correção')}
          ${statCard('alertCircle', 'danger', overview.anomaliasCriticas ?? 0, 'Anomalias críticas', 'Exigem autorização')}
        </div>
      </div>

      <div class="grid grid-2 mt-16">
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">Missões recentes</h2><p class="card-subtitle">Últimas operações registradas</p></div>
            <button class="btn btn-sm btn-ghost" type="button" data-nav="missions">Ver todas ${icon('chevronRight', 13)}</button>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:520px">
              <thead><tr><th>Missão</th><th>Situação</th><th>Prioridade</th><th></th></tr></thead>
              <tbody>
                ${(d.missions || []).length
                  ? d.missions.slice(0, 5).map((m) => `
                    <tr>
                      <td><div class="cell-title">${escapeHtml(m.codigo)}</div><div class="cell-sub truncate" style="max-width:220px">${escapeHtml(m.objetivo)}</div></td>
                      <td>${badge(m.situacao, missionTone(m.situacao))}</td>
                      <td>${badge(m.prioridade, priorityTone(m.prioridade))}</td>
                      <td><div class="row-actions"><button class="icon-action" type="button" data-action="mission-details" data-id="${escapeHtml(m.id)}" title="Detalhes">${icon('eye', 15)}</button></div></td>
                    </tr>`).join('')
                  : `<tr><td colspan="4">${emptyState('target', 'Nenhuma missão', 'Crie uma missão para começar.')}</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">Anomalias recentes</h2><p class="card-subtitle">Incidentes que exigem atenção</p></div>
            <button class="btn btn-sm btn-ghost" type="button" data-nav="anomalies">Ver todas ${icon('chevronRight', 13)}</button>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:520px">
              <thead><tr><th>Anomalia</th><th>Risco</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                ${(d.anomalies || []).length
                  ? d.anomalies.slice(0, 5).map((a) => `
                    <tr>
                      <td><div class="cell-title truncate" style="max-width:240px">${escapeHtml(a.divergencia)}</div><div class="cell-sub">${escapeHtml(a.evento?.titulo || 'Evento')}</div></td>
                      <td>${badge(a.risco, riskTone(a.risco))}</td>
                      <td>${badge(a.situacao, anomalyTone(a.situacao))}</td>
                      <td><div class="row-actions"><button class="icon-action" type="button" data-action="anomaly-history" data-id="${escapeHtml(a.id)}" title="Histórico">${icon('clock', 15)}</button></div></td>
                    </tr>`).join('')
                  : `<tr><td colspan="4">${emptyState('alert', 'Nenhuma anomalia', 'Registre uma anomalia para começar.')}</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
}

/* ---------------- Agents ---------------- */

function renderAgentsView() {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Agentes', `${state.counts.agents ?? 0} agentes cadastrados`, canManageAgents()
        ? `<button class="btn btn-primary" type="button" data-action="new-agent">${icon('plus', 15)} Novo agente</button>` : '')}
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">Equipe temporal</h2><p class="card-subtitle">Disponibilidade, especialidade e histórico</p></div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-left">
              <div class="search-box">${icon('search', 15)}<input data-filter="agent-search" value="${escapeHtml(state.filters.agentSearch)}" placeholder="Buscar por nome, codinome ou especialidade"></div>
              <select class="select-compact" data-filter="agent-situation">
                <option value="">Todas as situações</option>
                ${options(SITUACOES_AGENTE, state.filters.agentSituation)}
              </select>
            </div>
            <div class="toolbar-right"><span class="hint" id="agents-count">${filteredAgents().length} exibidos</span></div>
          </div>
          <div id="agents-table">${agentsTableHtml()}</div>
        </div>
      </div>
    </div>`;
}

function agentsTableHtml() {
  const agents = filteredAgents();
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Agente</th><th>Especialidade</th><th>Situação</th><th>Criado em</th><th></th></tr></thead>
        <tbody>
          ${agents.length ? agents.map((a) => `
            <tr>
              <td><div class="cell-title">${escapeHtml(a.codinome)}</div><div class="cell-sub">${escapeHtml(a.nome)}</div></td>
              <td>${escapeHtml(a.especialidade)}</td>
              <td>${badge(a.situacao, agentTone(a.situacao))}</td>
              <td>${formatDate(a.createdAt)}</td>
              <td>
                <div class="row-actions">
                  ${canManageAgents() ? `
                    <button class="icon-action" type="button" data-action="edit-agent" data-id="${escapeHtml(a.id)}" title="Editar">${icon('edit', 15)}</button>
                    <button class="icon-action" type="button" data-action="agent-situation" data-id="${escapeHtml(a.id)}" title="Alterar situação">${icon('activity', 15)}</button>` : ''}
                  ${state.profile === 'ADMINISTRADOR' ? `<button class="icon-action danger" type="button" data-action="delete-agent" data-id="${escapeHtml(a.id)}" title="Remover">${icon('trash', 15)}</button>` : ''}
                </div>
              </td>
            </tr>`).join('')
            : `<tr><td colspan="5">${emptyState('users', 'Nenhum agente encontrado', 'Ajuste os filtros ou cadastre um novo agente.')}</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function filteredAgents() {
  const q = state.filters.agentSearch.toLowerCase();
  return (state.cache.agents || []).filter((a) => {
    const text = `${a.nome} ${a.codinome} ${a.especialidade}`.toLowerCase();
    return (!q || text.includes(q)) && (!state.filters.agentSituation || a.situacao === state.filters.agentSituation);
  });
}

/* ---------------- Events ---------------- */

function renderEventsView() {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Eventos históricos', `${state.counts.events ?? 0} eventos monitorados`, canCreateEvents()
        ? `<button class="btn btn-primary" type="button" data-action="new-event">${icon('plus', 15)} Novo evento</button>` : '')}
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">Linha temporal monitorada</h2><p class="card-subtitle">Acontecimentos relevantes para a estabilidade</p></div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-left">
              <div class="search-box">${icon('search', 15)}<input data-filter="event-search" value="${escapeHtml(state.filters.eventSearch)}" placeholder="Buscar por título ou local"></div>
              <select class="select-compact" data-filter="event-importance">
                <option value="">Todas as importâncias</option>
                ${options(IMPORTANCIAS_EVENTO, state.filters.eventImportance)}
              </select>
            </div>
            <div class="toolbar-right"><span class="hint" id="events-count">${filteredEvents().length} exibidos</span></div>
          </div>
          <div id="events-table">${eventsTableHtml()}</div>
        </div>
      </div>
    </div>`;
}

function eventsTableHtml() {
  const events = filteredEvents();
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Evento</th><th>Data</th><th>Local</th><th>Importância</th><th></th></tr></thead>
        <tbody>
          ${events.length ? events.map((e) => `
            <tr>
              <td><div class="cell-title">${escapeHtml(e.titulo)}</div><div class="cell-sub truncate" style="max-width:340px">${escapeHtml(e.descricao || 'Sem descrição')}</div></td>
              <td>${formatDateOnly(e.dataEvento)}</td>
              <td>${escapeHtml(e.localizacao || '—')}</td>
              <td>${badge(e.importancia, importanceTone(e.importancia))}</td>
              <td><div class="row-actions"><button class="icon-action" type="button" data-action="view-event" data-id="${escapeHtml(e.id)}" title="Detalhes">${icon('eye', 15)}</button></div></td>
            </tr>`).join('')
            : `<tr><td colspan="5">${emptyState('calendar', 'Nenhum evento encontrado', 'Ajuste os filtros ou cadastre um novo evento.')}</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function filteredEvents() {
  const q = state.filters.eventSearch.toLowerCase();
  return (state.cache.events || []).filter((e) => {
    const text = `${e.titulo} ${e.localizacao || ''}`.toLowerCase();
    return (!q || text.includes(q)) && (!state.filters.eventImportance || e.importancia === state.filters.eventImportance);
  });
}

/* ---------------- Anomalies ---------------- */

function renderAnomaliesView() {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Anomalias temporais', `${state.counts.anomalies ?? 0} anomalias registradas`, canCreateAnomalies()
        ? `<button class="btn btn-primary" type="button" data-action="new-anomaly">${icon('plus', 15)} Nova anomalia</button>` : '')}
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">Incidentes e divergências</h2><p class="card-subtitle">Risco, situação e vínculo com o evento monitorado</p></div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-left">
              <div class="search-box">${icon('search', 15)}<input data-filter="anomaly-search" value="${escapeHtml(state.filters.anomalySearch)}" placeholder="Buscar por divergência ou evento"></div>
              <select class="select-compact" data-filter="anomaly-situation">
                <option value="">Todas as situações</option>
                ${options(SITUACOES_ANOMALIA, state.filters.anomalySituation)}
              </select>
              <select class="select-compact" data-filter="anomaly-risk">
                <option value="">Todos os riscos</option>
                ${options(RISCOS_ANOMALIA, state.filters.anomalyRisk)}
              </select>
            </div>
            <div class="toolbar-right"><span class="hint" id="anomalies-count">${filteredAnomalies().length} exibidas</span></div>
          </div>
          <div id="anomalies-table">${anomaliesTableHtml()}</div>
        </div>
      </div>
    </div>`;
}

function anomaliesTableHtml() {
  const anomalies = filteredAnomalies();
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Anomalia</th><th>Risco</th><th>Situação</th><th>Detectada em</th><th></th></tr></thead>
        <tbody>
          ${anomalies.length ? anomalies.map((a) => `
            <tr>
              <td><div class="cell-title truncate" style="max-width:360px">${escapeHtml(a.divergencia)}</div><div class="cell-sub">${escapeHtml(a.evento?.titulo || 'Evento não carregado')}</div></td>
              <td>${badge(a.risco, riskTone(a.risco))}</td>
              <td>${badge(a.situacao, anomalyTone(a.situacao))}</td>
              <td>${formatDate(a.detectadaEm)}</td>
              <td>
                <div class="row-actions">
                  <button class="icon-action" type="button" data-action="anomaly-history" data-id="${escapeHtml(a.id)}" title="Histórico">${icon('clock', 15)}</button>
                  ${canManageMissions() ? `
                    <button class="icon-action" type="button" data-action="anomaly-situation" data-id="${escapeHtml(a.id)}" title="Alterar situação">${icon('activity', 15)}</button>
                    <button class="icon-action" type="button" data-action="anomaly-risk" data-id="${escapeHtml(a.id)}" title="Alterar risco">${icon('alert', 15)}</button>` : ''}
                  ${canCreateMissions() ? `<button class="icon-action success" type="button" data-action="anomaly-to-mission" data-id="${escapeHtml(a.id)}" title="Criar missão">${icon('target', 15)}</button>` : ''}
                </div>
              </td>
            </tr>`).join('')
            : `<tr><td colspan="5">${emptyState('alert', 'Nenhuma anomalia encontrada', 'Ajuste os filtros ou registre uma nova anomalia.')}</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function filteredAnomalies() {
  const q = state.filters.anomalySearch.toLowerCase();
  return (state.cache.anomalies || []).filter((a) => {
    const text = `${a.divergencia} ${a.evento?.titulo || ''}`.toLowerCase();
    return (!q || text.includes(q))
      && (!state.filters.anomalySituation || a.situacao === state.filters.anomalySituation)
      && (!state.filters.anomalyRisk || a.risco === state.filters.anomalyRisk);
  });
}

/* ---------------- Missions ---------------- */

function renderMissionsView() {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Missões temporais', `${state.counts.missions ?? 0} missões registradas`, canCreateMissions()
        ? `<button class="btn btn-primary" type="button" data-action="new-mission">${icon('plus', 15)} Nova missão</button>` : '')}
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">Operações em andamento e histórico</h2><p class="card-subtitle">Designação, autorização, execução e encerramento</p></div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-left">
              <div class="search-box">${icon('search', 15)}<input data-filter="mission-search" value="${escapeHtml(state.filters.missionSearch)}" placeholder="Buscar por código, objetivo ou anomalia"></div>
              <select class="select-compact" data-filter="mission-situation">
                <option value="">Todas as situações</option>
                ${options(SITUACOES_MISSAO, state.filters.missionSituation)}
              </select>
            </div>
            <div class="toolbar-right"><span class="hint" id="missions-count">${filteredMissions().length} exibidas</span></div>
          </div>
          <div id="missions-table">${missionsTableHtml()}</div>
        </div>
      </div>
    </div>`;
}

function missionsTableHtml() {
  const missions = filteredMissions();
  return `
    <div class="table-wrap">
      <table class="data-table" style="min-width:980px">
        <thead><tr><th>Missão</th><th>Anomalia</th><th>Prioridade</th><th>Situação</th><th>Agentes</th><th></th></tr></thead>
        <tbody>
          ${missions.length ? missions.map((m) => `
            <tr>
              <td><div class="cell-title">${escapeHtml(m.codigo)}</div><div class="cell-sub truncate" style="max-width:240px">${escapeHtml(m.objetivo)}</div></td>
              <td><div class="cell-sub truncate" style="max-width:220px">${escapeHtml(m.anomalia?.divergencia || '—')}</div></td>
              <td>${badge(m.prioridade, priorityTone(m.prioridade))}</td>
              <td>${badge(m.situacao, missionTone(m.situacao))}</td>
              <td><div class="tag-list">${(m.agentes || []).length ? m.agentes.map((a) => badge(a.codinome, 'muted')).join('') : '<span class="hint">—</span>'}</div></td>
              <td><div class="row-actions">${missionActionButtons(m)}</div></td>
            </tr>`).join('')
            : `<tr><td colspan="6">${emptyState('target', 'Nenhuma missão encontrada', 'Ajuste os filtros ou crie uma nova missão.')}</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function filteredMissions() {
  const q = state.filters.missionSearch.toLowerCase();
  return (state.cache.missions || []).filter((m) => {
    const text = `${m.codigo} ${m.objetivo} ${m.anomalia?.divergencia || ''}`.toLowerCase();
    return (!q || text.includes(q)) && (!state.filters.missionSituation || m.situacao === state.filters.missionSituation);
  });
}

function missionActionButtons(m) {
  const buttons = [
    `<button class="icon-action" type="button" data-action="mission-details" data-id="${escapeHtml(m.id)}" title="Detalhes">${icon('eye', 15)}</button>`
  ];
  if (m.situacao === 'PLANEJADA') {
    buttons.push(`<button class="icon-action" type="button" data-action="authorize" data-id="${escapeHtml(m.id)}" title="Autorizar">${icon('shield', 15)}</button>`);
    buttons.push(`<button class="icon-action" type="button" data-action="designate" data-id="${escapeHtml(m.id)}" title="Designar agente">${icon('users', 15)}</button>`);
  }
  if (m.situacao === 'PLANEJADA' || m.situacao === 'AUTORIZADA') {
    buttons.push(`<button class="icon-action success" type="button" data-action="start-mission" data-id="${escapeHtml(m.id)}" title="Iniciar">${icon('play', 15)}</button>`);
    buttons.push(`<button class="icon-action danger" type="button" data-action="cancel-mission" data-id="${escapeHtml(m.id)}" title="Cancelar">${icon('x', 15)}</button>`);
  }
  if (m.situacao === 'EM_EXECUCAO') {
    buttons.push(`<button class="icon-action" type="button" data-action="intervene" data-id="${escapeHtml(m.id)}" title="Intervir">${icon('zap', 15)}</button>`);
    buttons.push(`<button class="icon-action" type="button" data-action="occurrence" data-id="${escapeHtml(m.id)}" title="Ocorrência">${icon('file', 15)}</button>`);
    buttons.push(`<button class="icon-action success" type="button" data-action="conclude" data-id="${escapeHtml(m.id)}" title="Concluir">${icon('check', 15)}</button>`);
    buttons.push(`<button class="icon-action danger" type="button" data-action="fail" data-id="${escapeHtml(m.id)}" title="Falhar">${icon('xCircle', 15)}</button>`);
    buttons.push(`<button class="icon-action danger" type="button" data-action="cancel-mission" data-id="${escapeHtml(m.id)}" title="Cancelar">${icon('x', 15)}</button>`);
  }
  if (m.situacao === 'CONCLUIDA' || m.situacao === 'FALHOU') {
    buttons.push(`<button class="icon-action" type="button" data-action="mission-closure" data-id="${escapeHtml(m.id)}" title="Encerramento">${icon('file', 15)}</button>`);
  }
  return buttons.join('');
}

/* ---------------- Occurrences view ---------------- */

function renderOccurrencesView() {
  const missions = state.cache.missions || [];
  const selected = missions.find((m) => m.id === state.occurrenceMissionId);
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Ocorrências', 'Informações observadas durante a execução de uma missão', '')}
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">Missão</h2><p class="card-subtitle">Selecione a missão para ver ou registrar ocorrências</p></div>
          <button class="btn btn-primary" type="button" data-action="new-occurrence" ${selected?.situacao === 'EM_EXECUCAO' ? '' : 'disabled'}>${icon('plus', 15)} Registrar ocorrência</button>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-left">
              <select class="select-compact" data-select="occurrence-mission" style="min-width:320px">
                ${missions.length ? missions.map((m) => `<option value="${escapeHtml(m.id)}" ${m.id === state.occurrenceMissionId ? 'selected' : ''}>${escapeHtml(m.codigo)} · ${escapeHtml(m.situacao)}</option>`).join('') : '<option value="">Nenhuma missão</option>'}
              </select>
              ${selected ? badge(selected.situacao, missionTone(selected.situacao)) : ''}
            </div>
            <div class="toolbar-right"><span class="hint">${selected ? escapeHtml(selected.objetivo) : 'Selecione uma missão'}</span></div>
          </div>
          <div id="occurrences-list">${occurrencesListHtml()}</div>
        </div>
      </div>
    </div>`;
}

function renderOccurrencesList() {
  const el = document.getElementById('occurrences-list');
  if (el) el.innerHTML = occurrencesListHtml();
}

function occurrencesListHtml() {
  const list = state.cache.occurrences;
  if (!list) return `<div class="page-loading"><div class="skeleton skeleton-card"></div></div>`;
  if (!list.length) return emptyState('file', 'Nenhuma ocorrência', 'Esta missão ainda não possui ocorrências registradas.');
  return `
    <div class="grid grid-2 mt-16">
      ${list.map((o) => `
        <div class="card">
          <div class="card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <div>
                ${badge(typeLabel(o.tipo), 'purple')}
                <div class="cell-sub" style="margin-top:6px">${formatDate(o.registradaEm)} · ${escapeHtml(o.registradaPor || 'sistema')}</div>
              </div>
            </div>
            <p class="hint mt-16">${escapeHtml(o.descricao || 'Sem descrição')}</p>
            <pre class="code-block mt-16">${escapeHtml(formatJson(o.dados))}</pre>
          </div>
        </div>`).join('')}
    </div>`;
}

/* ---------------- Stability view ---------------- */

function renderStabilityView() {
  const data = state.cache.stability;
  if (!data) return;
  const overview = data.overview || {};
  const stability = data.stability || {};
  const index = Number(stability.indice ?? 0);
  const factors = stability.fatores || {};
  const main = document.getElementById('main');

  main.innerHTML = `
    <div class="main-inner fade-in">
      ${pageHeader('Estabilidade temporal', 'Indicador operacional de 0 a 100', `
        <button class="btn" type="button" data-action="refresh-stability">${icon('refresh', 15)} Atualizar</button>
      `)}
      <div class="grid grid-2">
        <div class="card gauge-card">
          ${gaugeHtml(index)}
          <div>
            <div class="card-title">Índice atual</div>
            <p class="card-subtitle" style="margin-bottom:14px">Quanto mais perto de 100, mais estável.</p>
            <div class="gauge-factors">${factorRows(factors)}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div><h2 class="card-title">Como o índice é calculado</h2><p class="card-subtitle">Fórmula simples e explicável</p></div></div>
          <div class="card-body">
            <p class="hint" style="font-size:12px;line-height:1.7">O índice começa em 100 e subtrai uma penalidade ponderada: anomalias críticas, demais anomalias ativas, missões em execução, missões que falharam e intervenções severas. O resultado é limitado entre 0 e 100 e fica em cache no Redis por 60 segundos.</p>
            <div class="kv mt-16">
              ${kvRow('Anomalias críticas', factors.anomaliasCriticas ?? 0)}
              ${kvRow('Anomalias ativas', factors.anomaliasAtivas ?? 0)}
              ${kvRow('Missões em execução', factors.missoesEmExecucao ?? 0)}
              ${kvRow('Missões que falharam', factors.missoesFalhou ?? 0)}
              ${kvRow('Intervenções severas', factors.intervencoesSeveras ?? 0)}
            </div>
          </div>
        </div>
      </div>
      <div class="grid grid-4 mt-16">
        ${statCard('users', 'success', overview.agentesDisponiveis ?? 0, 'Agentes disponíveis', 'Prontos para designação')}
        ${statCard('target', 'warning', overview.missoesEmExecucao ?? 0, 'Missões em execução', 'Operações em andamento')}
        ${statCard('alert', 'indigo', overview.anomaliasAtivas ?? 0, 'Anomalias ativas', 'Aguardando correção')}
        ${statCard('alertCircle', 'danger', overview.anomaliasCriticas ?? 0, 'Anomalias críticas', 'Exigem autorização')}
      </div>
    </div>`;
}

/* ---------------- Actions ---------------- */

async function handleAction(action, el) {
  try {
    const id = el.dataset.id;
    if (action === 'toggle-sidebar') {
      document.body.classList.toggle('sidebar-open');
    } else if (action === 'logout') {
      await logout();
    } else if (action === 'switch-profile') {
      openProfileSwitcher();
    } else if (action === 'copy-token') {
      await copyToken();
    } else if (action === 'token-login') {
      openTokenLogin();
    } else if (action === 'open-settings') {
      openSettings();
    } else if (action === 'new-agent') {
      openAgentForm();
    } else if (action === 'edit-agent') {
      openAgentForm(findAgent(id));
    } else if (action === 'agent-situation') {
      openAgentSituation(findAgent(id));
    } else if (action === 'delete-agent') {
      await deleteAgent(findAgent(id));
    } else if (action === 'new-event') {
      openEventForm();
    } else if (action === 'view-event') {
      openEventDetails(findEvent(id));
    } else if (action === 'new-anomaly') {
      await openAnomalyForm();
    } else if (action === 'anomaly-situation') {
      openAnomalySituation(findAnomaly(id));
    } else if (action === 'anomaly-risk') {
      openAnomalyRisk(findAnomaly(id));
    } else if (action === 'anomaly-history') {
      await openAnomalyHistory(findAnomaly(id));
    } else if (action === 'anomaly-to-mission') {
      await openMissionForm(id);
    } else if (action === 'new-mission') {
      await openMissionForm();
    } else if (action === 'designate') {
      await openDesignate(findMission(id));
    } else if (action === 'authorize') {
      openAuthorize(findMission(id));
    } else if (action === 'start-mission') {
      await startMission(findMission(id));
    } else if (action === 'intervene') {
      openIntervene(findMission(id));
    } else if (action === 'occurrence') {
      openOccurrenceForm(findMission(id));
    } else if (action === 'conclude') {
      openConclude(findMission(id));
    } else if (action === 'fail') {
      openFail(findMission(id));
    } else if (action === 'cancel-mission') {
      await cancelMission(findMission(id));
    } else if (action === 'mission-details') {
      await openMissionDetails(findMission(id));
    } else if (action === 'mission-closure') {
      await openClosure(findMission(id));
    } else if (action === 'new-occurrence') {
      openOccurrenceForm(findMission(state.occurrenceMissionId));
    } else if (action === 'refresh-stability') {
      await loadStability();
    }
  } catch (err) {
    toast(err.message || 'Erro inesperado.', 'danger', 'Falha na operação');
  }
}

function findAgent(id) { return (state.cache.agents || state.cache.dashboard?.agents || []).find((a) => a.id === id); }
function findEvent(id) { return (state.cache.events || []).find((e) => e.id === id); }
function findAnomaly(id) { return (state.cache.anomalies || state.cache.dashboard?.anomalies || []).find((a) => a.id === id); }
function findMission(id) { return (state.cache.missions || state.cache.dashboard?.missions || []).find((m) => m.id === id); }

/* ---------------- Agent forms ---------------- */

function openAgentForm(agent = null) {
  const isEdit = Boolean(agent);
  openModal({
    title: isEdit ? 'Editar agente' : 'Novo agente',
    subtitle: isEdit ? agent.codinome : 'Cadastre um membro da Continuum Authority',
    submitLabel: isEdit ? 'Salvar alterações' : 'Criar agente',
    body: `
      <div class="form-grid">
        ${field('Nome', 'nome', 'text', agent?.nome || '', { required: true, span: true })}
        ${field('Codinome', 'codinome', 'text', agent?.codinome || '', { required: !isEdit, disabled: isEdit })}
        ${field('Especialidade', 'especialidade', 'text', agent?.especialidade || '', { required: true })}
      </div>`,
    onSubmit: async (fd) => {
      const nome = String(fd.get('nome') || '').trim();
      const codinome = String(fd.get('codinome') || '').trim();
      const especialidade = String(fd.get('especialidade') || '').trim();
      if (isEdit) await api('PUT', `/agentes/${agent.id}`, { nome, especialidade });
      else await api('POST', '/agentes', { nome, codinome, especialidade });
      toast(isEdit ? 'Agente atualizado.' : 'Agente criado.', 'success');
      await refreshCurrentView();
    }
  });
}

function openAgentSituation(agent) {
  if (!agent) return;
  openModal({
    title: 'Alterar situação do agente',
    subtitle: agent.codinome,
    submitLabel: 'Salvar situação',
    body: `
      <div class="field">
        <label for="f-situacao">Nova situação</label>
        <select id="f-situacao" name="situacao">${options(SITUACOES_AGENTE, agent.situacao)}</select>
      </div>
      <p class="hint mt-16">Agentes em missão não podem ter a situação alterada até o encerramento da missão.</p>`,
    onSubmit: async (fd) => {
      await api('PATCH', `/agentes/${agent.id}/situacao`, { situacao: fd.get('situacao') });
      toast('Situação atualizada.', 'success');
      await refreshCurrentView();
    }
  });
}

async function deleteAgent(agent) {
  if (!agent) return;
  confirmDialog({
    title: 'Remover agente',
    message: `Remover ${agent.codinome}? Agentes com histórico em missões não podem ser removidos.`,
    confirmLabel: 'Remover',
    onConfirm: async () => {
      await api('DELETE', `/agentes/${agent.id}`);
      toast('Agente removido.', 'success');
      await refreshCurrentView();
    }
  });
}

/* ---------------- Event forms ---------------- */

function openEventForm() {
  openModal({
    title: 'Novo evento histórico',
    subtitle: 'Registre um ponto monitorado da linha temporal',
    submitLabel: 'Criar evento',
    body: `
      <div class="form-grid">
        ${field('Título', 'titulo', 'text', '', { required: true, span: true })}
        ${textareaField('Descrição', 'descricao', '', { span: true })}
        ${field('Data do evento', 'dataEvento', 'date', '', { required: true })}
        ${field('Localização', 'localizacao', 'text', '')}
        <div class="field span-2">
          <label for="f-importancia">Importância</label>
          <select id="f-importancia" name="importancia">${options(IMPORTANCIAS_EVENTO, 'MODERADA')}</select>
        </div>
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', '/eventos', {
        titulo: fd.get('titulo'),
        descricao: fd.get('descricao'),
        dataEvento: fd.get('dataEvento'),
        localizacao: fd.get('localizacao'),
        importancia: fd.get('importancia')
      });
      toast('Evento criado.', 'success');
      await refreshCurrentView();
    }
  });
}

function openEventDetails(event) {
  if (!event) return;
  openModal({
    title: event.titulo,
    subtitle: 'Evento histórico monitorado',
    body: `
      <div class="kv">
        ${kvRow('Data', formatDateOnly(event.dataEvento))}
        ${kvRow('Localização', event.localizacao || '—')}
        ${kvRow('Importância', badge(event.importancia, importanceTone(event.importancia)))}
        ${kvRow('Criado em', formatDate(event.createdAt))}
      </div>
      <p class="hint mt-16">${escapeHtml(event.descricao || 'Sem descrição.')}</p>`
  });
}

/* ---------------- Anomaly forms ---------------- */

async function openAnomalyForm() {
  const page = await api('GET', '/eventos?size=100');
  const events = page.content || [];
  if (!events.length) {
    toast('Cadastre um evento antes de criar uma anomalia.', 'warning');
    return;
  }
  openModal({
    title: 'Nova anomalia temporal',
    subtitle: 'Registre uma divergência em relação a um evento',
    submitLabel: 'Criar anomalia',
    body: `
      <div class="form-grid">
        <div class="field span-2">
          <label for="f-eventoId">Evento afetado</label>
          <select id="f-eventoId" name="eventoId" required>${events.map((e) => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.titulo)}</option>`).join('')}</select>
        </div>
        ${textareaField('Divergência observada', 'divergencia', '', { span: true, required: true })}
        <div class="field">
          <label for="f-risco">Risco</label>
          <select id="f-risco" name="risco">${options(RISCOS_ANOMALIA, 'MODERADO')}</select>
        </div>
        ${field('Origem (quando conhecida)', 'origem', 'text', '')}
        ${textareaField('Observações', 'observacoes', '', { span: true })}
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', '/anomalias', {
        eventoId: fd.get('eventoId'),
        divergencia: fd.get('divergencia'),
        risco: fd.get('risco'),
        origem: fd.get('origem'),
        observacoes: fd.get('observacoes')
      });
      toast('Anomalia criada.', 'success');
      await refreshCurrentView();
    }
  });
}

function openAnomalySituation(anomaly) {
  if (!anomaly) return;
  openModal({
    title: 'Alterar situação da anomalia',
    subtitle: anomaly.divergencia,
    submitLabel: 'Salvar situação',
    body: `<div class="field"><label for="f-situacao">Nova situação</label><select id="f-situacao" name="situacao">${options(SITUACOES_ANOMALIA, anomaly.situacao)}</select></div>`,
    onSubmit: async (fd) => {
      await api('PATCH', `/anomalias/${anomaly.id}/situacao`, { situacao: fd.get('situacao') });
      toast('Situação atualizada.', 'success');
      await refreshCurrentView();
    }
  });
}

function openAnomalyRisk(anomaly) {
  if (!anomaly) return;
  openModal({
    title: 'Alterar risco da anomalia',
    subtitle: anomaly.divergencia,
    submitLabel: 'Salvar risco',
    body: `<div class="field"><label for="f-risco">Novo risco</label><select id="f-risco" name="risco">${options(RISCOS_ANOMALIA, anomaly.risco)}</select></div>`,
    onSubmit: async (fd) => {
      await api('PATCH', `/anomalias/${anomaly.id}/risco`, { risco: fd.get('risco') });
      toast('Risco atualizado.', 'success');
      await refreshCurrentView();
    }
  });
}

async function openAnomalyHistory(anomaly) {
  if (!anomaly) return;
  const docs = await api('GET', `/anomalias/${anomaly.id}/historico`);
  const list = Array.isArray(docs) ? docs : [];
  openModal({
    title: 'Histórico da anomalia',
    subtitle: anomaly.divergencia,
    wide: true,
    body: list.length
      ? `<div class="timeline">${list.map((doc) => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <div class="timeline-title">${escapeHtml(eventoLabel(doc.tipoEvento))}</div>
              <div class="timeline-meta">${formatDate(doc.instante)} · ${escapeHtml(doc.ator || 'sistema')}</div>
              <pre class="code-block timeline-detail">${escapeHtml(formatJson(doc.detalhe))}</pre>
            </div>
          </div>`).join('')}</div>`
      : emptyState('clock', 'Sem histórico', 'Nenhum evento registrado para esta anomalia.')
  });
}

/* ---------------- Mission forms ---------------- */

async function openMissionForm(anomalyId = '') {
  const page = await api('GET', '/anomalias?size=100');
  const anomalies = (page.content || []).filter((a) => a.situacao !== 'IRREVERSIVEL');
  if (!anomalies.length) {
    toast('Crie uma anomalia (não irreversível) antes de criar uma missão.', 'warning');
    return;
  }
  const selected = anomalies.some((a) => a.id === anomalyId) ? anomalyId : anomalies[0].id;
  const code = `MSN-${Math.floor(1000 + Math.random() * 9000)}`;
  openModal({
    title: 'Nova missão temporal',
    subtitle: 'Planeje uma operação de investigação ou correção',
    submitLabel: 'Criar missão',
    body: `
      <div class="form-grid">
        ${field('Código', 'codigo', 'text', code, { required: true })}
        ${field('Destino temporal', 'destinoTemporal', 'text', '')}
        <div class="field span-2">
          <label for="f-anomaliaId">Anomalia relacionada</label>
          <select id="f-anomaliaId" name="anomaliaId" required>
            ${anomalies.map((a) => `<option value="${escapeHtml(a.id)}" ${a.id === selected ? 'selected' : ''}>${escapeHtml(a.divergencia)} · ${escapeHtml(a.risco)}</option>`).join('')}
          </select>
        </div>
        ${textareaField('Objetivo', 'objetivo', '', { span: true, required: true })}
        <div class="field span-2">
          <label for="f-prioridade">Prioridade</label>
          <select id="f-prioridade" name="prioridade">${options(PRIORIDADES_MISSAO, 'NORMAL')}</select>
        </div>
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', '/missoes', {
        codigo: fd.get('codigo'),
        objetivo: fd.get('objetivo'),
        anomaliaId: fd.get('anomaliaId'),
        destinoTemporal: fd.get('destinoTemporal'),
        prioridade: fd.get('prioridade')
      });
      toast('Missão criada.', 'success');
      await refreshCurrentView();
    }
  });
}

async function openDesignate(mission) {
  if (!mission) return;
  const page = await api('GET', '/agentes/disponiveis?size=100');
  const agents = page.content || [];
  if (!agents.length) {
    toast('Nenhum agente disponível para designação.', 'warning');
    return;
  }
  openModal({
    title: 'Designar agente',
    subtitle: `${mission.codigo} · ${mission.objetivo}`,
    submitLabel: 'Designar',
    body: `
      <div class="field">
        <label for="f-agenteId">Agente disponível</label>
        <select id="f-agenteId" name="agenteId">${agents.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.codinome)} · ${escapeHtml(a.nome)} · ${escapeHtml(a.especialidade)}</option>`).join('')}</select>
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', `/missoes/${mission.id}/agentes`, { agenteId: fd.get('agenteId') });
      toast('Agente designado.', 'success');
      await refreshCurrentView();
    }
  });
}

function openAuthorize(mission) {
  if (!mission) return;
  openModal({
    title: 'Autorizar missão',
    subtitle: `${mission.codigo} · prioridade ${mission.prioridade}`,
    submitLabel: 'Autorizar',
    body: `
      <div class="field">
        <label for="f-observacao">Observação</label>
        <textarea id="f-observacao" name="observacao" placeholder="Justificativa da autorização"></textarea>
      </div>
      <p class="hint mt-16">O responsável gravado será o usuário autenticado.</p>`,
    onSubmit: async (fd) => {
      await api('POST', `/missoes/${mission.id}/autorizacoes`, { observacao: fd.get('observacao') });
      toast('Missão autorizada.', 'success');
      await refreshCurrentView();
    }
  });
}

async function startMission(mission) {
  if (!mission) return;
  await api('POST', `/missoes/${mission.id}/iniciar`);
  toast('Missão iniciada.', 'success');
  await refreshCurrentView();
}

function openIntervene(mission) {
  if (!mission) return;
  const agents = mission.agentes || [];
  if (!agents.length) {
    toast('A missão não possui agentes participantes.', 'warning');
    return;
  }
  openModal({
    title: 'Registrar intervenção',
    subtitle: `${mission.codigo} · ${mission.objetivo}`,
    submitLabel: 'Registrar intervenção',
    body: `
      <div class="form-grid">
        <div class="field span-2">
          <label for="f-agenteId">Agente responsável</label>
          <select id="f-agenteId" name="agenteId">${agents.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.codinome)} · ${escapeHtml(a.nome)}</option>`).join('')}</select>
        </div>
        ${field('Ação executada', 'acao', 'text', '', { required: true, span: true })}
        ${textareaField('Justificativa', 'justificativa', '', { span: true, required: true })}
        <div class="field">
          <label for="f-impacto">Impacto</label>
          <select id="f-impacto" name="impacto">${options(IMPACTOS_INTERVENCAO, 'CONTROLADO')}</select>
        </div>
        ${field('Resultado observado', 'resultado', 'text', '')}
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', `/missoes/${mission.id}/intervencoes`, {
        agenteId: fd.get('agenteId'),
        acao: fd.get('acao'),
        justificativa: fd.get('justificativa'),
        impacto: fd.get('impacto'),
        resultado: fd.get('resultado')
      });
      toast('Intervenção registrada.', 'success');
      await refreshCurrentView();
    }
  });
}

function openConclude(mission) {
  if (!mission) return;
  openModal({
    title: 'Concluir missão',
    subtitle: `${mission.codigo} · ${mission.objetivo}`,
    submitLabel: 'Concluir missão',
    body: `
      <div class="form-grid">
        ${field('Resultado', 'resultado', 'text', 'sucesso', { required: true, span: true })}
        ${textareaField('Resumo', 'resumo', '', { span: true })}
        ${field('Impacto observado', 'impactoObservado', 'text', '', { span: true })}
        <div class="field span-2">
          <label for="f-situacaoFinalAnomalia">Situação final da anomalia</label>
          <select id="f-situacaoFinalAnomalia" name="situacaoFinalAnomalia">
            <option value="">Manter situação atual</option>
            ${options(SITUACOES_ANOMALIA, 'ESTABILIZADA')}
          </select>
        </div>
        ${textareaField('Observações', 'observacoes', '', { span: true })}
      </div>`,
    onSubmit: async (fd) => {
      await api('POST', `/missoes/${mission.id}/concluir`, {
        resultado: fd.get('resultado'),
        resumo: fd.get('resumo'),
        impactoObservado: fd.get('impactoObservado'),
        situacaoFinalAnomalia: fd.get('situacaoFinalAnomalia') || null,
        observacoes: fd.get('observacoes')
      });
      toast('Missão concluída.', 'success');
      await refreshCurrentView();
    }
  });
}

function openFail(mission) {
  if (!mission) return;
  openModal({
    title: 'Encerrar missão como falha',
    subtitle: `${mission.codigo} · ${mission.objetivo}`,
    submitLabel: 'Marcar como falha',
    danger: true,
    body: `
      <div class="form-grid">
        ${field('Resultado', 'resultado', 'text', 'falhou', { required: true, span: true })}
        ${textareaField('Resumo', 'resumo', '', { span: true })}
        ${field('Impacto observado', 'impactoObservado', 'text', '', { span: true })}
        ${textareaField('Observações', 'observacoes', '', { span: true })}
      </div>
      <p class="hint mt-16">A anomalia não será resolvida automaticamente.</p>`,
    onSubmit: async (fd) => {
      await api('POST', `/missoes/${mission.id}/falhar`, {
        resultado: fd.get('resultado'),
        resumo: fd.get('resumo'),
        impactoObservado: fd.get('impactoObservado'),
        observacoes: fd.get('observacoes')
      });
      toast('Missão marcada como falha.', 'warning');
      await refreshCurrentView();
    }
  });
}

async function cancelMission(mission) {
  if (!mission) return;
  confirmDialog({
    title: 'Cancelar missão',
    message: `Cancelar ${mission.codigo}? Os agentes serão liberados.`,
    confirmLabel: 'Cancelar missão',
    onConfirm: async () => {
      await api('POST', `/missoes/${mission.id}/cancelar`);
      toast('Missão cancelada.', 'info');
      await refreshCurrentView();
    }
  });
}

async function openMissionDetails(mission) {
  if (!mission) return;
  const [interventions, occurrences] = await Promise.all([
    api('GET', `/missoes/${mission.id}/intervencoes`),
    api('GET', `/missoes/${mission.id}/ocorrencias`)
  ]);
  let closure = null;
  if (mission.situacao === 'CONCLUIDA' || mission.situacao === 'FALHOU') {
    try { closure = await api('GET', `/missoes/${mission.id}/encerramento`); } catch { closure = null; }
  }

  openModal({
    title: `Missão ${mission.codigo}`,
    subtitle: mission.objetivo,
    wide: true,
    body: `
      <div class="kv">
        ${kvRow('Situação', badge(mission.situacao, missionTone(mission.situacao)))}
        ${kvRow('Prioridade', badge(mission.prioridade, priorityTone(mission.prioridade)))}
        ${kvRow('Anomalia', mission.anomalia?.divergencia || '—')}
        ${kvRow('Destino temporal', mission.destinoTemporal || '—')}
        ${kvRow('Criada em', formatDate(mission.createdAt))}
      </div>
      ${mission.destinoTemporal ? '<div id="mission-destino" class="mt-16"></div>' : ''}
      <div class="mt-16">
        <div class="card-subtitle" style="margin-bottom:8px">Agentes</div>
        <div class="tag-list">${(mission.agentes || []).length ? mission.agentes.map((a) => badge(a.codinome, 'muted')).join('') : '<span class="hint">Nenhum agente designado.</span>'}</div>
      </div>
      <div class="mt-24">
        <div class="card-subtitle" style="margin-bottom:8px">Intervenções</div>
        ${Array.isArray(interventions) && interventions.length
          ? `<div class="timeline">${interventions.map((i) => `
              <div class="timeline-item"><div class="timeline-dot"></div><div class="timeline-content">
                <div class="timeline-title">${escapeHtml(i.acao)}</div>
                <div class="timeline-meta">${formatDate(i.instante)} · ${escapeHtml(i.agente?.codinome || 'agente')} · ${escapeHtml(i.impacto)}</div>
                <div class="hint">${escapeHtml(i.justificativa || '')}</div>
              </div></div>`).join('')}</div>`
          : '<p class="hint">Nenhuma intervenção registrada.</p>'}
      </div>
      <div class="mt-24">
        <div class="card-subtitle" style="margin-bottom:8px">Ocorrências</div>
        ${Array.isArray(occurrences) && occurrences.length
          ? `<div class="stack">${occurrences.map((o) => `<div class="card"><div class="card-body"><div class="cell-title">${escapeHtml(typeLabel(o.tipo))}</div><div class="cell-sub">${formatDate(o.registradaEm)} · ${escapeHtml(o.registradaPor || 'sistema')}</div><p class="hint mt-16">${escapeHtml(o.descricao || '')}</p><pre class="code-block mt-16">${escapeHtml(formatJson(o.dados))}</pre></div></div>`).join('')}</div>`
          : '<p class="hint">Nenhuma ocorrência registrada.</p>'}
      </div>
      ${closure ? `<div class="mt-24"><div class="card-subtitle" style="margin-bottom:8px">Encerramento</div><div class="kv">${kvRow('Resultado', closure.resultado)}${kvRow('Resumo', closure.resumo || '—')}${kvRow('Impacto observado', closure.impactoObservado || '—')}${kvRow('Situação final da anomalia', closure.situacaoFinalAnomalia || '—')}${kvRow('Encerrada em', formatDate(closure.encerradaEm))}</div></div>` : ''}
    `
  });
  if (mission.destinoTemporal) renderMissionMap(mission.destinoTemporal);
}

/* ---------------- Destination map ---------------- */

const GEO_CACHE_KEY = 'cc_geo_cache';
const geoPending = new Map();

function splitDestino(destino) {
  const raw = String(destino || '').trim();
  if (!raw) return { data: '', local: '' };
  const idx = raw.indexOf('/');
  if (idx === -1) return { data: '', local: raw };
  return { data: raw.slice(0, idx).trim(), local: raw.slice(idx + 1).trim() };
}

function loadGeoCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(GEO_CACHE_KEY));
    return cache && typeof cache === 'object' ? cache : {};
  } catch {
    return {};
  }
}

function saveGeoCache(cache) {
  try {
    localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // cache é otimização; se falhar, o mapa ainda funciona
  }
}

async function geocodeLocation(local) {
  const key = local.toLowerCase();
  const cache = loadGeoCache();
  if (key in cache) return cache[key];
  if (geoPending.has(key)) return geoPending.get(key);

  const promise = (async () => {
    try {
      const q = encodeURIComponent(local);
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=1&language=pt&format=json`, {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) return null;
      const data = await res.json();
      const hit = data?.results?.[0];
      const result = hit
        ? {
            lat: Number(hit.latitude),
            lon: Number(hit.longitude),
            label: [hit.name, hit.admin1, hit.country].filter(Boolean).join(', ')
          }
        : null;
      const next = loadGeoCache();
      next[key] = result;
      saveGeoCache(next);
      return result;
    } catch {
      return null;
    } finally {
      geoPending.delete(key);
    }
  })();

  geoPending.set(key, promise);
  return promise;
}

function osmEmbedUrl({ lat, lon }) {
  const delta = 0.02;
  const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
}

function osmSearchUrl(local) {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(local)}`;
}

async function renderMissionMap(destino) {
  const el = document.getElementById('mission-destino');
  if (!el) return;
  const { local } = splitDestino(destino);
  if (!local) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `<div class="mission-map-note">Localizando “${escapeHtml(local)}”…</div>`;
  const coords = await geocodeLocation(local);
  if (!document.getElementById('mission-destino')) return;
  if (!coords) {
    el.innerHTML = `<div class="mission-map-note">Não foi possível localizar “${escapeHtml(local)}” no mapa. <a href="${osmSearchUrl(local)}" target="_blank" rel="noopener">Ver no OpenStreetMap</a>.</div>`;
    return;
  }
  el.innerHTML = `
    <iframe class="mission-map" title="Mapa de ${escapeHtml(coords.label || local)}" src="${osmEmbedUrl(coords)}" loading="lazy"></iframe>
    <div class="mission-map-caption">${escapeHtml(coords.label || local)} · <a href="${osmSearchUrl(local)}" target="_blank" rel="noopener">OpenStreetMap</a></div>`;
}

async function openClosure(mission) {
  if (!mission) return;
  try {
    const closure = await api('GET', `/missoes/${mission.id}/encerramento`);
    openModal({
      title: `Encerramento · ${mission.codigo}`,
      subtitle: mission.objetivo,
      body: `<div class="kv">
        ${kvRow('Resultado', closure.resultado)}
        ${kvRow('Resumo', closure.resumo || '—')}
        ${kvRow('Impacto observado', closure.impactoObservado || '—')}
        ${kvRow('Situação final da anomalia', closure.situacaoFinalAnomalia || '—')}
        ${kvRow('Observações', closure.observacoes || '—')}
        ${kvRow('Encerrada em', formatDate(closure.encerradaEm))}
      </div>`
    });
  } catch {
    toast('Esta missão ainda não possui encerramento.', 'warning');
  }
}

/* ---------------- Occurrence form ---------------- */

function openOccurrenceForm(mission) {
  if (!mission) {
    toast('Selecione uma missão.', 'warning');
    return;
  }
  if (mission.situacao !== 'EM_EXECUCAO') {
    toast('Só é possível registrar ocorrências em missões em execução.', 'warning');
    return;
  }

  openModal({
    title: 'Registrar ocorrência',
    subtitle: `${mission.codigo} · ${mission.objetivo}`,
    submitLabel: 'Registrar ocorrência',
    body: `
      <div class="form-grid">
        <div class="field span-2">
          <label for="f-tipo">Tipo</label>
          <select id="f-tipo" name="tipo">${OCCURRENCE_TYPES.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select>
        </div>
        ${textareaField('Descrição', 'descricao', '', { span: true, required: true })}
      </div>
      <div id="occ-extra" class="mt-16"></div>`,
    onSubmit: async (fd) => {
      const tipo = fd.get('tipo');
      const descricao = fd.get('descricao');
      let dados = {};

      if (tipo === 'DISTORSAO_TEMPORAL') {
        dados = {
          intensidade: Number(fd.get('intensidade')),
          duracao: fd.get('duracao')
        };
      } else if (tipo === 'EVIDENCIA_TEMPORAL') {
        dados = {
          objeto: fd.get('objeto'),
          periodoEstimado: fd.get('periodoEstimado'),
          confiabilidade: fd.get('confiabilidade')
        };
      } else {
        const raw = String(fd.get('dadosJson') || '').trim();
        if (raw) {
          try { dados = JSON.parse(raw); } catch { throw new Error('JSON inválido no campo de dados adicionais.'); }
        }
      }

      await api('POST', `/missoes/${mission.id}/ocorrencias`, { tipo, descricao, dados });
      toast('Ocorrência registrada.', 'success');
      await refreshCurrentView();
    }
  });

  const typeSelect = document.getElementById('f-tipo');
  typeSelect?.addEventListener('change', renderOccurrenceExtra);
  renderOccurrenceExtra();
}

function renderOccurrenceExtra() {
  const type = document.getElementById('f-tipo')?.value;
  const extra = document.getElementById('occ-extra');
  if (!extra) return;

  if (type === 'DISTORSAO_TEMPORAL') {
    extra.innerHTML = `
      <div class="form-grid">
        ${field('Intensidade (0-100)', 'intensidade', 'number', '50', { required: true })}
        ${field('Duração', 'duracao', 'text', '', { required: true, placeholder: 'ex.: 3min' })}
      </div>`;
  } else if (type === 'EVIDENCIA_TEMPORAL') {
    extra.innerHTML = `
      <div class="form-grid">
        ${field('Objeto', 'objeto', 'text', '', { required: true })}
        ${field('Período estimado', 'periodoEstimado', 'text', '')}
        <div class="field">
          <label for="f-confiabilidade">Confiabilidade</label>
          <select id="f-confiabilidade" name="confiabilidade">${options(['BAIXA', 'MEDIA', 'ALTA'], 'MEDIA')}</select>
        </div>
      </div>`;
  } else {
    extra.innerHTML = `
      <div class="field">
        <label for="f-dadosJson">Dados adicionais (JSON, opcional)</label>
        <textarea id="f-dadosJson" name="dadosJson" placeholder='{"campo":"valor"}'></textarea>
        <span class="hint">O MongoDB aceita campos diferentes por tipo de ocorrência.</span>
      </div>`;
  }
}

/* ---------------- Settings ---------------- */

function openSettings() {
  openModal({
    title: 'Configurações',
    subtitle: 'Endereço da API do Continuum Control',
    submitLabel: 'Salvar configuração',
    body: `
      <div class="field">
        <label for="f-apiBase">URL da API</label>
        <input id="f-apiBase" name="apiBase" type="url" value="${escapeHtml(getApiBase())}" placeholder="http://localhost:8080" required>
        <span class="hint">O backend precisa estar com CORS habilitado para o frontend (já configurado neste projeto).</span>
      </div>`,
    onSubmit: async (fd) => {
      setApiBase(fd.get('apiBase'));
      toast('Configuração salva.', 'success');
      if (state.token) render();
      else renderLogin();
    }
  });
}

/* ---------------- UI helpers ---------------- */

function pageHeader(title, subtitle, actions = '') {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(title)}</h1>
        <p class="page-subtitle">${escapeHtml(subtitle)}</p>
      </div>
      ${actions ? `<div class="page-header-actions">${actions}</div>` : ''}
    </div>`;
}

function pageLoading() {
  return `
    <div class="main-inner page-loading">
      <div class="skeleton skeleton-line" style="width:240px;height:30px"></div>
      <div class="grid grid-4">
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
      </div>
      <div class="skeleton skeleton-card" style="height:280px"></div>
    </div>`;
}

function errorView(err) {
  return `
    <div class="main-inner fade-in">
      <div class="card">
        <div class="error-state">
          <div class="empty-icon">${icon('alertCircle', 24)}</div>
          <h3>Não foi possível carregar</h3>
          <p>${escapeHtml(err.message || 'Erro inesperado.')}</p>
          <button class="btn btn-primary mt-16" type="button" data-retry="1">${icon('refresh', 15)} Tentar novamente</button>
        </div>
      </div>
    </div>`;
}

function emptyState(iconName, title, text) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon(iconName, 22)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
    </div>`;
}

function gaugeHtml(index) {
  const value = Math.max(0, Math.min(100, Number(index) || 0));
  const circumference = 2 * Math.PI * 52;
  const offset = circumference * (1 - value / 100);
  const color = value >= 70 ? 'var(--success)' : value >= 40 ? 'var(--warning)' : 'var(--danger)';
  return `
    <div class="gauge-wrap">
      <svg class="gauge" viewBox="0 0 120 120">
        <circle class="gauge-bg" cx="60" cy="60" r="52"/>
        <circle class="gauge-value" cx="60" cy="60" r="52" style="stroke:${color};stroke-dasharray:${circumference};stroke-dashoffset:${offset}"/>
      </svg>
      <div class="gauge-center">
        <div>
          <div class="gauge-index" style="color:${color}">${value}</div>
          <div class="gauge-label">Estabilidade</div>
        </div>
      </div>
    </div>`;
}

function factorRows(factors) {
  const entries = [
    ['Anomalias críticas', factors.anomaliasCriticas],
    ['Anomalias ativas', factors.anomaliasAtivas],
    ['Missões em execução', factors.missoesEmExecucao],
    ['Missões falharam', factors.missoesFalhou],
    ['Intervenções severas', factors.intervencoesSeveras]
  ];
  return entries.map(([label, value]) => `
    <div class="factor-row">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value ?? 0)}</strong>
    </div>`).join('');
}

function statCard(iconName, tone, value, label, foot) {
  return `
    <div class="card stat-card">
      <div class="stat-icon ${tone}">${icon(iconName, 20)}</div>
      <div>
        <div class="stat-value">${escapeHtml(value)}</div>
        <div class="stat-label">${escapeHtml(label)}</div>
        <div class="stat-foot">${escapeHtml(foot)}</div>
      </div>
    </div>`;
}

function kvRow(key, value) {
  return `<div class="kv-row"><span class="kv-key">${escapeHtml(key)}</span><span class="kv-value">${value}</span></div>`;
}

function options(values, selected) {
  return values.map((value) => `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
}

function field(label, name, type = 'text', value = '', opts = {}) {
  const span = opts.span ? ' span-2' : '';
  const required = opts.required ? ' required' : '';
  const disabled = opts.disabled ? ' disabled' : '';
  const placeholder = opts.placeholder ? ` placeholder="${escapeHtml(opts.placeholder)}"` : '';
  const min = opts.min != null ? ` min="${escapeHtml(opts.min)}"` : '';
  const max = opts.max != null ? ` max="${escapeHtml(opts.max)}"` : '';
  return `
    <div class="field${span}">
      <label for="f-${name}">${escapeHtml(label)}</label>
      <input id="f-${name}" name="${name}" type="${type}" value="${escapeHtml(value)}"${required}${disabled}${placeholder}${min}${max}>
    </div>`;
}

function textareaField(label, name, value = '', opts = {}) {
  const span = opts.span ? ' span-2' : '';
  const required = opts.required ? ' required' : '';
  const placeholder = opts.placeholder ? ` placeholder="${escapeHtml(opts.placeholder)}"` : '';
  return `
    <div class="field${span}">
      <label for="f-${name}">${escapeHtml(label)}</label>
      <textarea id="f-${name}" name="${name}"${required}${placeholder}>${escapeHtml(value)}</textarea>
    </div>`;
}

function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

function profileLabel(profile) {
  return ({
    OPERADOR: 'Operador',
    AGENTE: 'Agente',
    SUPERVISOR: 'Supervisor',
    ADMINISTRADOR: 'Administrador'
  })[profile] || profile || 'Visitante';
}

function canManageAgents() {
  return state.profile === 'ADMINISTRADOR' || state.profile === 'SUPERVISOR';
}

function canCreateEvents() {
  return state.profile === 'ADMINISTRADOR' || state.profile === 'SUPERVISOR' || state.profile === 'OPERADOR';
}

function canCreateAnomalies() {
  return canCreateEvents();
}

function canCreateMissions() {
  return state.profile === 'ADMINISTRADOR' || state.profile === 'SUPERVISOR' || state.profile === 'OPERADOR';
}

function canManageMissions() {
  return state.profile === 'ADMINISTRADOR' || state.profile === 'SUPERVISOR';
}

function agentTone(situacao) {
  return ({ DISPONIVEL: 'success', EM_MISSAO: 'info', SUSPENSO: 'warning', INATIVO: 'muted' })[situacao] || 'muted';
}

function anomalyTone(situacao) {
  return ({
    DETECTADA: 'info', EM_ANALISE: 'warning', CONFIRMADA: 'purple',
    EM_CORRECAO: 'warning', ESTABILIZADA: 'success', IRREVERSIVEL: 'danger'
  })[situacao] || 'muted';
}

function riskTone(risco) {
  return ({ BAIXO: 'success', MODERADO: 'info', ALTO: 'warning', CRITICO: 'danger' })[risco] || 'muted';
}

function importanceTone(importancia) {
  return ({ BAIXA: 'muted', MODERADA: 'info', ALTA: 'warning', CRITICA: 'danger' })[importancia] || 'muted';
}

function priorityTone(prioridade) {
  return ({ BAIXA: 'muted', NORMAL: 'info', ALTA: 'warning', EMERGENCIA: 'danger' })[prioridade] || 'muted';
}

function missionTone(situacao) {
  return ({
    PLANEJADA: 'muted', AUTORIZADA: 'info', EM_EXECUCAO: 'warning',
    CONCLUIDA: 'success', CANCELADA: 'muted', FALHOU: 'danger'
  })[situacao] || 'muted';
}

function typeLabel(tipo) {
  const found = OCCURRENCE_TYPES.find(([value]) => value === tipo);
  return found ? found[1] : tipo;
}

function eventoLabel(tipo) {
  return TIPO_EVENTO[tipo] || tipo;
}

function updateCurrentTable() {
  if (state.view === 'agents') {
    const el = document.getElementById('agents-table');
    if (el) el.innerHTML = agentsTableHtml();
    const count = document.getElementById('agents-count');
    if (count) count.textContent = `${filteredAgents().length} exibidos`;
  } else if (state.view === 'events') {
    const el = document.getElementById('events-table');
    if (el) el.innerHTML = eventsTableHtml();
    const count = document.getElementById('events-count');
    if (count) count.textContent = `${filteredEvents().length} exibidos`;
  } else if (state.view === 'anomalies') {
    const el = document.getElementById('anomalies-table');
    if (el) el.innerHTML = anomaliesTableHtml();
    const count = document.getElementById('anomalies-count');
    if (count) count.textContent = `${filteredAnomalies().length} exibidas`;
  } else if (state.view === 'missions') {
    const el = document.getElementById('missions-table');
    if (el) el.innerHTML = missionsTableHtml();
    const count = document.getElementById('missions-count');
    if (count) count.textContent = `${filteredMissions().length} exibidas`;
  }
}

