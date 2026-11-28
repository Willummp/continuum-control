import { getEntries, getActive, setActive, clearHistory, subscribe } from './api.js';

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"/><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  xCircle: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
  alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
};

export function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

export function badge(text, tone = 'muted') {
  return `<span class="badge badge-${tone}">${escapeHtml(text)}</span>`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatDateOnly(value) {
  if (!value) return '—';
  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  return formatDate(value);
}

export function formatTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatJson(value) {
  if (value === undefined || value === null) return '—';
  if (typeof value === 'string') {
    try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
  }
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

export function methodBadge(method) {
  const m = String(method || 'GET').toUpperCase();
  return `<span class="method method-${m.toLowerCase()}">${escapeHtml(m)}</span>`;
}

export function statusBadge(entry) {
  if (!entry) return '';
  if (entry.pending) return '<span class="status status-pending">···</span>';
  if (entry.status === 'network') return '<span class="status status-network">ERR</span>';
  const status = Number(entry.status);
  const cls = status >= 500 ? 'status-5xx' : status >= 400 ? 'status-4xx' : 'status-2xx';
  return `<span class="status ${cls}">${escapeHtml(entry.status)}</span>`;
}

/* ---------------- Modal ---------------- */

let modalState = null;

export function openModal({ title, subtitle = '', body = '', submitLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, wide = false, onSubmit = null }) {
  modalState = { title, subtitle, body, submitLabel, cancelLabel, danger, wide, onSubmit };
  renderModal();
  setTimeout(() => {
    const first = document.querySelector('#modal-form input, #modal-form select, #modal-form textarea');
    if (first) first.focus();
  }, 40);
}

export function closeModal() {
  modalState = null;
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

export function confirmDialog({ title, message, confirmLabel = 'Confirmar', onConfirm }) {
  openModal({
    title,
    body: `<p class="hint" style="font-size:13px;line-height:1.6">${escapeHtml(message)}</p>`,
    submitLabel: confirmLabel,
    danger: true,
    onSubmit: onConfirm
  });
}

function renderModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  if (!modalState) { root.innerHTML = ''; return; }

  const hasForm = typeof modalState.onSubmit === 'function';
  const body = hasForm ? `<form id="modal-form" novalidate>${modalState.body}<div class="modal-error" id="modal-error"></div></form>` : modalState.body;
  const footer = hasForm
    ? `<div class="modal-footer"><button type="button" class="btn btn-ghost" data-ui-action="close-modal">${escapeHtml(modalState.cancelLabel)}</button><button type="submit" form="modal-form" id="modal-submit" class="btn ${modalState.danger ? 'btn-danger' : 'btn-primary'}">${escapeHtml(modalState.submitLabel)}</button></div>`
    : `<div class="modal-footer"><button type="button" class="btn btn-ghost" data-ui-action="close-modal">Fechar</button></div>`;

  root.innerHTML = `
    <div class="modal-overlay" data-ui-action="modal-overlay">
      <div class="modal ${modalState.wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-header">
          <div>
            <h3 class="modal-title" id="modal-title">${escapeHtml(modalState.title)}</h3>
            ${modalState.subtitle ? `<p class="modal-subtitle">${escapeHtml(modalState.subtitle)}</p>` : ''}
          </div>
          <button class="modal-close" type="button" data-ui-action="close-modal" aria-label="Fechar">${icon('x', 18)}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer}
      </div>
    </div>`;
}

/* ---------------- Toast ---------------- */

export function toast(message, tone = 'info', title = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  const iconName = tone === 'success' ? 'checkCircle' : tone === 'danger' ? 'xCircle' : tone === 'warning' ? 'alertCircle' : 'info';
  el.className = `toast toast-${tone}`;
  el.innerHTML = `${icon(iconName, 17)}<div>${title ? `<strong>${escapeHtml(title)}</strong>` : ''}<span>${escapeHtml(message)}</span></div>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = '0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 4200);
}

/* ---------------- Request inspector ---------------- */

let panelOpen = false;
let historyOpen = false;
let activeTab = 'request';
let lastActiveId = null;
let expandedHistoryId = null;

export function initRequestUI() {
  subscribe(() => {
    const active = getActive();
    if (active && active.id !== lastActiveId) {
      lastActiveId = active.id;
      panelOpen = true;
      activeTab = 'request';
    }
    renderRequestPanel();
    renderHistoryDrawer();
    updateHistoryBadge();
  });

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-request-action]');
    if (!el) return;
    const action = el.dataset.requestAction;

    if (action === 'close-panel') {
      panelOpen = false;
      renderRequestPanel();
    } else if (action === 'open-history') {
      openHistory();
    } else if (action === 'close-history') {
      historyOpen = false;
      renderHistoryDrawer();
    } else if (action === 'clear-history') {
      clearHistory();
      expandedHistoryId = null;
      historyOpen = true;
      renderHistoryDrawer();
    } else if (action === 'tab-request') {
      activeTab = 'request';
      renderRequestPanel();
    } else if (action === 'tab-response') {
      activeTab = 'response';
      renderRequestPanel();
    } else if (action === 'history-entry') {
      const entry = getEntries().find((item) => item.id === el.dataset.id);
      if (entry) {
        expandedHistoryId = expandedHistoryId === entry.id ? null : entry.id;
        setActive(entry);
        panelOpen = true;
        activeTab = 'request';
        renderHistoryDrawer();
      }
    } else if (action === 'copy-request' || action === 'copy-response') {
      const entry = getActive();
      if (!entry) return;
      const text = formatJson(action === 'copy-request' ? entry.requestBody : entry.response);
      copyText(text);
    } else if (action === 'copy-history-request' || action === 'copy-history-response') {
      const entry = getEntries().find((item) => item.id === el.dataset.id);
      if (!entry) return;
      copyText(formatJson(action === 'copy-history-request' ? entry.requestBody : entry.response));
    }
  });

  renderRequestPanel();
  renderHistoryDrawer();
  updateHistoryBadge();
}

export function openHistory() {
  historyOpen = true;
  renderHistoryDrawer();
}

export function closeHistory() {
  historyOpen = false;
  renderHistoryDrawer();
}

function renderRequestPanel() {
  const root = document.getElementById('request-panel');
  if (!root) return;
  const entry = getActive();
  if (!panelOpen || !entry) { root.innerHTML = ''; return; }

  const requestText = entry.requestBody === null || entry.requestBody === undefined
    ? 'Sem corpo de requisição.'
    : formatJson(entry.requestBody);
  const responseText = entry.pending
    ? '<span class="spinner"></span>'
    : entry.response === null || entry.response === undefined
      ? 'Sem corpo de resposta.'
      : formatJson(entry.response);

  root.innerHTML = `
    <div class="request-card">
      <div class="request-header">
        ${methodBadge(entry.method)}
        <span class="request-path" title="${escapeHtml(entry.path)}">${escapeHtml(entry.path)}</span>
        ${statusBadge(entry)}
        <button class="icon-action" type="button" data-request-action="close-panel" title="Fechar">${icon('x', 15)}</button>
      </div>
      <div class="request-meta">
        <span>${escapeHtml(formatTime(entry.at))}</span>
        ${entry.duration !== null ? `<span>${escapeHtml(entry.duration)} ms</span>` : '<span>em andamento...</span>'}
        <span class="mono">${escapeHtml(String(entry.id).slice(0, 8))}</span>
      </div>
      <div class="tabs">
        <button class="tab ${activeTab === 'request' ? 'active' : ''}" type="button" data-request-action="tab-request">Requisição</button>
        <button class="tab ${activeTab === 'response' ? 'active' : ''}" type="button" data-request-action="tab-response">Resposta</button>
      </div>
      <div class="request-body">
        ${activeTab === 'request'
          ? (entry.requestBody === null || entry.requestBody === undefined
            ? '<div class="code-empty">Sem corpo de requisição (GET/DELETE ou ação sem body).</div>'
            : `<pre class="code-block">${escapeHtml(requestText)}</pre>`)
          : (entry.pending
            ? '<div class="code-empty"><span class="spinner"></span> Aguardando resposta...</div>'
            : (entry.response === null || entry.response === undefined
              ? '<div class="code-empty">Sem corpo de resposta.</div>'
              : `<pre class="code-block">${escapeHtml(responseText)}</pre>`))}
      </div>
      <div class="request-actions">
        <div class="left">
          <button class="copy-btn" type="button" data-request-action="copy-request">${icon('copy', 12)} corpo</button>
          <button class="copy-btn" type="button" data-request-action="copy-response">${icon('copy', 12)} resposta</button>
        </div>
        <div class="right">
          <button class="copy-btn" type="button" data-request-action="open-history">${icon('clock', 12)} histórico</button>
        </div>
      </div>
    </div>`;
}

function renderHistoryDrawer() {
  const root = document.getElementById('history-drawer');
  if (!root) return;
  if (!historyOpen) { root.innerHTML = ''; return; }

  const entries = getEntries();
  const list = entries.length
    ? entries.map((entry) => {
        const expanded = expandedHistoryId === entry.id;
        return `
          <div class="history-entry">
            <button class="history-item ${getActive()?.id === entry.id ? 'active' : ''} ${expanded ? 'expanded' : ''}" type="button" data-request-action="history-entry" data-id="${escapeHtml(entry.id)}" aria-expanded="${expanded}">
              <div class="history-item-top">
                ${methodBadge(entry.method)}
                <span class="history-item-path" title="${escapeHtml(entry.path)}">${escapeHtml(entry.path)}</span>
                ${statusBadge(entry)}
              </div>
              <div class="history-item-meta">
                <span>${escapeHtml(formatDate(entry.at))}</span>
                ${entry.duration !== null ? `<span>· ${escapeHtml(entry.duration)} ms</span>` : ''}
                <span class="history-expand">${icon('chevronRight', 12)}</span>
              </div>
            </button>
            ${expanded ? historyDetailsHtml(entry) : ''}
          </div>`;
      }).join('')
    : `<div class="history-empty">${icon('clock', 34)}<div>Nenhuma requisição registrada ainda.</div><div style="margin-top:4px;font-size:11px">Interaja com a API para começar.</div></div>`;

  root.innerHTML = `
    <div class="history-overlay" data-request-action="close-history"></div>
    <aside class="history-drawer" aria-label="Histórico de requisições">
      <div class="history-header">
        <div>
          <h3>Histórico de requisições</h3>
          <p>${entries.length} ${entries.length === 1 ? 'requisição registrada' : 'requisições registradas'}</p>
        </div>
        <div style="display:flex;gap:6px">
          <button class="icon-btn" type="button" data-request-action="clear-history" title="Limpar histórico">${icon('trash', 16)}</button>
          <button class="icon-btn" type="button" data-request-action="close-history" title="Fechar">${icon('x', 16)}</button>
        </div>
      </div>
      <div class="history-list">${list}</div>
    </aside>`;
}

function historyDetailsHtml(entry) {
  const request = entry.requestBody === null || entry.requestBody === undefined
    ? '<div class="code-empty">Sem corpo de requisição.</div>'
    : `<pre class="code-block">${escapeHtml(formatJson(entry.requestBody))}</pre>`;
  const response = entry.pending
    ? '<div class="code-empty"><span class="spinner"></span> Aguardando resposta...</div>'
    : entry.response === null || entry.response === undefined
      ? '<div class="code-empty">Sem corpo de resposta.</div>'
      : `<pre class="code-block">${escapeHtml(formatJson(entry.response))}</pre>`;

  return `
    <div class="history-details">
      <div class="history-detail">
        <div class="history-detail-head">
          <span>Requisição</span>
          <button class="copy-btn" type="button" data-request-action="copy-history-request" data-id="${escapeHtml(entry.id)}">${icon('copy', 12)} copiar</button>
        </div>
        ${request}
      </div>
      <div class="history-detail">
        <div class="history-detail-head">
          <span>Resposta</span>
          <button class="copy-btn" type="button" data-request-action="copy-history-response" data-id="${escapeHtml(entry.id)}">${icon('copy', 12)} copiar</button>
        </div>
        ${response}
      </div>
    </div>`;
}

function updateHistoryBadge() {
  const count = getEntries().length;
  document.querySelectorAll('.history-badge').forEach((badgeEl) => {
    badgeEl.textContent = count > 99 ? '99+' : String(count);
    badgeEl.classList.toggle('hidden', count === 0);
  });
}

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => toast('Conteúdo copiado.', 'success'))
      .catch(() => toast('Não foi possível copiar.', 'warning'));
  } else {
    toast('Clipboard não disponível neste navegador.', 'warning');
  }
}

/* ---------------- Global UI handlers ---------------- */

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-ui-action]');
  if (!el) return;
  if (el.dataset.uiAction === 'close-modal') {
    closeModal();
  } else if (el.dataset.uiAction === 'modal-overlay' && event.target === el) {
    closeModal();
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('#modal-form');
  if (!form || !modalState?.onSubmit) return;
  event.preventDefault();

  const submit = document.getElementById('modal-submit');
  const error = document.getElementById('modal-error');
  if (error) error.textContent = '';
  if (submit) {
    submit.disabled = true;
    submit.innerHTML = '<span class="spinner"></span> Enviando...';
  }

  try {
    await modalState.onSubmit(new FormData(form));
    closeModal();
  } catch (err) {
    if (error) error.textContent = err.message || 'Erro ao executar a ação.';
    if (submit) {
      submit.disabled = false;
      submit.textContent = modalState?.submitLabel || 'Confirmar';
    }
  }
});
