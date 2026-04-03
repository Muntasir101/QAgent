# QAgent

**Author:** Muntasir Abdullah Mizan

AI-driven QA automation agent: plain-language scenarios → Claude-planned steps → Playwright execution with persisted run reports, screenshots, and optional Jira sync.

## Requirements

- **Node.js** 20+
- **Anthropic API** key (Claude)
- **Playwright** Chromium (install browsers once per machine — see below)

## Quick start

```bash
npm install
npm run playwright:install
```

Copy `env.example` to `.env` in the project root and set `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`). CLI commands load `.env` automatically via `dotenv`. Alternatively, export variables in your shell. Configure `config/planner.config.json`, `prompts/planner-system.txt`, and `scenario.txt`.

```bash
npm run start:plan
```

Optional arguments:

```bash
npm run start:plan -- config/planner.config.json prompts/planner-system.txt
```

### Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API authentication |
| `ANTHROPIC_MODEL` | Recommended | Exact model id from Anthropic Console |
| `ANTHROPIC_MODELS` | No | Comma-separated fallback model ids |

Shell examples (bash/zsh):

```bash
export ANTHROPIC_API_KEY="your_key"
export ANTHROPIC_MODEL="your_model_id"
```

## What a run produces

Each run writes a directory `output/<run-id>/` containing:

- **`report.json`** — Full execution payload (schema version, timestamps, config paths, every cycle, planned steps, step results).
- **`screenshots/cycle-N/`** — Per-step PNGs; failed steps also get a `*-failed.png` when the browser is still available.

Stdout prints a **short JSON summary** (status, paths, step success/fail counts). Full detail is always in `report.json`.

With `debug: true` in the planner config, progress lines go to **stderr** prefixed with `[qagent]`.

## Planner → executor flow

1. Read scenario text from the configured scenario file.
2. Capture page URL + HTML via Playwright; HTML is slimmed for the model context window.
3. Build prompts with system rules, scenario, page state, and rolling history (recent cycles).
4. Claude returns a JSON batch of steps (`done`, `notes`, `steps`).
5. Steps execute in Playwright (`navigate`, `click`, `fill`, `assert`, etc.).
6. Repeat until `done` is true or `maxCycles` is reached.

## Jira integration

Sync a Jira issue into local artifacts and (optionally) create linked Jira items by mode (`plain`, `xray`, `zephyr`).

1. Copy `config/jira.config.example.json` to `config/jira.config.json` and fill in credentials.
2. Run:

```bash
npm run jira:sync -- config/jira.config.json PROJ-123
```

Manual tests are generated under `tests/manual/`; Playwright drafts under `tests/e2e/`. Generators use **summary + description** lines when present so steps reflect the ticket text.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run check` | Typecheck without emit |
| `npm test` | Unit tests |
| `npm run playwright:install` | Install Chromium for Playwright |

## CI

GitHub Actions workflow (`.github/workflows/ci.yml`) runs `npm ci`, typecheck, and tests on push/PR to `main` or `master`.

## Troubleshooting

- **`invalid x-api-key`** — Key missing, wrong, or revoked. Create a new key in Anthropic Console and export it in the same shell session.
- **`model not_found`** — Model not enabled for your account. Set `ANTHROPIC_MODEL` to an id that appears in your Console, or add fallbacks via `ANTHROPIC_MODELS`.
- **Playwright browser missing** — Run `npm run playwright:install`.

## License

MIT — see [LICENSE](LICENSE).
