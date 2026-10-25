const API_KEY = 'cc_api_base';
const HISTORY_KEY = 'cc_request_history';
const DEFAULT_API = 'http://localhost:8080';
const HISTORY_LIMIT = 100;

let apiBase = localStorage.getItem(API_KEY) || DEFAULT_API;
let tokenProvider = () => '';
let unauthorizedHandler = () => {};
let entries = loadHistory();
let active = null;
const listeners = new Set();

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export function getApiBase() {
  return apiBase;
}

export function setApiBase(value) {
  apiBase = String(value || DEFAULT_API).replace(/\/+$/, '');
  localStorage.setItem(API_KEY, apiBase);
}

export function setTokenProvider(fn) {
  tokenProvider = fn;
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getEntries() {
  return entries;
}

export function getActive() {
  return active;
}

export function setActive(entry) {
  active = entry;
  notify();
}

export function clearHistory() {
  entries = [];
  localStorage.removeItem(HISTORY_KEY);
  notify();
}

export function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (/password|token|authorization|secret/i.test(key)) out[key] = '••••••';
      else out[key] = sanitize(val);
    }
    return out;
  }
  return value;
}

export async function api(method, path, body) {
  const entry = {
    id: uid(),
    at: new Date().toISOString(),
    method,
    path,
    requestBody: body === undefined ? null : sanitize(body),
    status: null,
    response: null,
    duration: null,
    error: null,
    pending: true
  };

  entries.unshift(entry);
  entries = entries.slice(0, HISTORY_LIMIT);
  active = entry;
  notify();

  const headers = { Accept: 'application/json' };
  const token = tokenProvider();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const started = performance.now();
  try {
    const res = await fetch(`${apiBase}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }

    entry.status = res.status;
    entry.response = sanitize(data);
    entry.duration = Math.round(performance.now() - started);
    entry.pending = false;

    if (res.status === 401 && path !== '/auth/login') unauthorizedHandler();

    if (!res.ok) {
      const message = data?.detail || data?.title || data?.message || `HTTP ${res.status}`;
      throw new ApiError(message, res.status, data);
    }

    return data;
  } catch (error) {
    entry.pending = false;
    entry.duration = entry.duration ?? Math.round(performance.now() - started);
    if (!entry.status) {
      entry.status = 'network';
      entry.error = error.message;
      entry.response = { erro: error.message };
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message || 'Falha de rede', entry.status, entry.response);
  } finally {
    persistHistory();
    notify();
  }
}

function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && !item.pending).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function persistHistory() {
  try {
    const finished = entries.filter((item) => !item.pending).slice(0, HISTORY_LIMIT);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(finished));
  } catch {
    // localStorage pode estar cheio ou indisponível; o histórico em memória continua.
  }
}

function notify() {
  listeners.forEach((fn) => {
    try { fn(); } catch { /* um listener quebrado não pode parar os outros */ }
  });
}
