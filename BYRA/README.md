# BYRA — AI Business Analysis & Startup Mentor

**From a spark of an idea to investor-ready.**
BYRA is a full-stack platform that takes a founder from a raw idea to a validated concept, market and competitor analysis, a business plan and a pitch deck, with an AI mentor alongside the whole way.

---

## Quick start

```bash
npm run setup     # installs server + client dependencies
npm run dev       # API on http://localhost:5000, app on http://localhost:5173 (opens automatically)
```

Production-style single server:

```bash
npm run build     # builds the React app into client/dist
npm start         # Express serves the API and the built app on http://localhost:5000
```

BYRA works **out of the box with no API key and no database**. It uses its built-in demo engine and stores data in `server/data/byra.json`.

### Turn on live AI (optional)

```bash
cp server/.env.example server/.env
```

Then set `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`, default `gpt-4o-mini`). Any OpenAI-compatible provider works via `OPENAI_BASE_URL`, for example Groq, OpenRouter or a local Ollama. Restart, and the sidebar shows **Live AI**. If the provider is ever unreachable, BYRA falls back to the demo engine automatically.

### Use MongoDB (optional)

Set `MONGODB_URI` (and optionally `MONGODB_DB`) in `server/.env`. If MongoDB can't be reached at startup, BYRA logs a warning and uses the local file store.

---

## The 10 modules

| # | Module | What it does |
|---|--------|--------------|
| 01 | **Idea Generator** | 10/20/50/100 ideas from 12 industries, filtered by capital, team, format, segment, skills, horizon, interests and location. Filter, sort, compare up to 3 side by side, save, or analyse in one click. |
| 02 | **Idea Validation** | Concept understanding, problem–solution checks, market need, 4-way feasibility, an indicative 0–100 score with a 7-factor breakdown, risks with severity, and recommendations. |
| 03 | **SWOT Analysis** | Four colour-coded quadrants plus TOWS strategies (S-O, W-O, S-T, W-T). |
| 04 | **Market Analysis** | TAM/SAM/SOM, customer segments with demographics, problem intensity, trends, a phased entry plan, a positioning statement and an interactive perceptual map. |
| 05 | **Competitor Analysis** | Direct and indirect competitors, threat levels, a feature comparison matrix, advantages and disadvantages, market gaps and differentiation. |
| 06 | **Business Plan** | A 12-section plan with sticky contents, a marketing budget mix, staffing and milestones, and a 3-year financial model with break-even and an interactive chart. |
| 07 | **Pitch Deck** | 13 investor-sequence slides, 3 themes, thumbnails, speaker notes, a full-screen presenter and 16:9 PDF export. |
| 08 | **AI Mentor** | Streaming chat with Markdown, venture-aware context (it reads your analyses), a saved conversation per venture, starter prompts, stop and copy. |
| 09 | **Saved Ventures** | A library with search, filters by industry and stage, sort, grid/list views, stars, edit, delete, and progress tracking. |
| 10 | **Reports & PDF** | Professionally typeset PDFs for every module, plus a one-click **complete dossier**. |

Extras: a ⌘/Ctrl-K command palette, dark and light themes, currency selection (₹ with lakh/crore formatting, $, €, £), JSON backup export and import, `?venture=<id>` deep links, and full keyboard and screen-reader support.

---

## Architecture

```
User → React (Vite) → Axios / fetch-stream → Express API → AI engine ─┬→ OpenAI-compatible LLM
                                                    │                 └→ offline demo engine (fallback)
                                                    └→ Store ─┬→ MongoDB
                                                              └→ JSON file
React dashboard → jsPDF → downloadable reports
```

- **Every live AI answer is merged onto the demo engine's schema** (`shapeLike`), so the UI never breaks on a missing field.
- **Financial figures always come from a deterministic month-by-month model**, so the plan, charts, break-even and pitch deck stay consistent with each other.
- Analyses build on each other: the plan reuses validation, SWOT, market and competitors, and the pitch reuses market, competitors and plan.

### API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Status, AI engine and database type |
| GET | `/api/categories` | Industry list |
| POST | `/api/ideas` | Generate ideas `{ category, count, capital, team, format, segment, technical, horizon, interests, location, currency }` |
| GET/POST | `/api/ventures` | List / create ventures |
| GET/PATCH/DELETE | `/api/ventures/:id` | Read / update / delete a venture |
| POST | `/api/ventures/import` | Import a BYRA backup |
| POST | `/api/analyze/:kind` | Run `validation`, `swot`, `market`, `competitors`, `plan` or `pitch` on `{ ventureId }` |
| POST | `/api/chat` (alias `/chat`) | Streaming mentor reply `{ messages, ventureId?, threadKey? }` |
| GET/DELETE | `/api/threads/:key` | Read / clear a saved conversation |

### Project structure

```
BYRA/
├─ client/                 React + Vite front end
│  └─ src/
│     ├─ components/       Layout, command palette, analysis shell, charts, UI kit
│     ├─ pages/            One page per module
│     ├─ lib/              API client, app store, PDF engine, formatting, catalog
│     └─ styles/           Design system (global.css) + page styles
├─ server/                 Express API
│  └─ src/
│     ├─ ai/               LLM client, prompts, engine, demo engine, knowledge base
│     ├─ db/store.js       MongoDB / JSON file storage
│     └─ routes.js
└─ scripts/dev.mjs         Runs API + client together
```

---

## Troubleshooting

- **"Can't reach the BYRA server"** — start it with `npm run dev`, or run `npm start` after building.
- **Windows: "An Application Control policy has blocked this file" (rollup)** — Smart App Control blocks Rollup's native addon. `client/package.json` already overrides Rollup with its WebAssembly build (`@rollup/wasm-node`), so a fresh `npm run setup` fixes it.
- **Port in use** — set `PORT` in `server/.env`, and update the proxy target in `client/vite.config.js`.

## Limitations

BYRA gives preliminary, AI-assisted guidance. Scores, market sizes and projections are indicative, and competitor details should be verified. Final business decisions remain the founder's.
