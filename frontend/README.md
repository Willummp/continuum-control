# Continuum Control — Frontend

Frontend em HTML, CSS e JavaScript puro (ES Modules), sem build e sem dependências externas.

## Como rodar

### Opção 1: tudo pelo Docker Compose (recomendado)

```bash
docker compose up --build -d
```

Isso sobe a API (`http://localhost:8080`) e o frontend (`http://localhost:5500`).

### Opção 2: backend no Docker e frontend local

1. Suba o backend:

   ```bash
   docker compose up --build -d
   ```

2. Em outro terminal, suba o frontend:

   ```bash
   cd frontend
   node server.js
   ```

   Ou, se preferir:

   ```bash
   cd frontend
   npm start
   ```

3. Abra `http://localhost:5500`.

A URL da API pode ser alterada no ícone de engrenagem (canto superior direito) ou na tela de login em **Configurar API**.

## Login

Use uma conta do seed:

| Usuário | Perfil | Senha |
|---|---|---|
| `admin` | ADMINISTRADOR | `continuum123` |
| `supervisor` | SUPERVISOR | `continuum123` |
| `operador` | OPERADOR | `continuum123` |
| `agente1` | AGENTE | `continuum123` |
| `agente2` | AGENTE | `continuum123` |

## O que o frontend cobre

- Dashboard com índice de estabilidade, contadores operacionais e listas recentes.
- Agentes: listagem, criação, edição, alteração de situação e remoção (conforme perfil).
- Eventos históricos: listagem, filtros e criação.
- Anomalias: listagem, filtros, criação, alteração de risco/situação e linha do tempo do histórico.
- Missões: criação, designação de agente, autorização, início, intervenção, ocorrência, conclusão, falha, cancelamento e encerramento.
- Ocorrências: seleção de missão, listagem e registro com campos específicos por tipo.
- Estabilidade: índice, fatores e explicação da fórmula.

## Inspetor de requisições

Toda chamada à API passa por `js/api.js` e aparece no painel flutuante no canto inferior direito:

- método, caminho, status e duração;
- corpo da requisição e corpo da resposta;
- abas **Requisição** e **Resposta**;
- botões para copiar os corpos.

O ícone de relógio na barra superior abre o **histórico** de requisições. Os últimos 100 registros ficam no `localStorage`. Senhas e tokens são mascarados antes de serem exibidos ou persistidos.

## Estrutura

```
frontend/
├── index.html
├── server.js          # servidor estático mínimo (Node, sem dependências)
├── package.json
├── css/styles.css
└── js/
    ├── api.js         # cliente HTTP + histórico de requisições
    ├── ui.js          # ícones, modais, toasts e inspetor de requisições
    └── app.js         # estado, navegação, telas e ações
```

## Observações

- O backend precisa permitir CORS para a origem do frontend. O projeto já inclui `CorsConfig.java` e habilita CORS no `SecurityConfig`.
- O token JWT é guardado no `localStorage` para simplificar a demonstração. Em produção, o ideal é usar cookies `HttpOnly`/`Secure` ou outro mecanismo mais seguro.
- Este frontend é de estudo/demonstração; não há build, bundler, framework ou dependências de npm.
