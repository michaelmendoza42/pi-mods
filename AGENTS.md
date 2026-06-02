# Project Agent

**Workspace Path:** `/Users/michael/Projects/Code/pi-mods`
*(Note to Pi: Your file write/edit tools run in a different directory by default. You MUST use absolute paths starting with the Workspace Path above for ALL file operations!)*

**Generated:** 2026-05-06

## Stack

- **Language:** TypeScript (ESM, `"type": "module"`) + Bash
- **Runtime:** Node.js (via pi's bundled environment)
- **Pi version:** peer `@earendil-works/pi-coding-agent >=0.56.1` (rebranded from `@mariozechner/`; old namespace breaks at runtime)
- **Key packages:**
  - `@ifi/pi-plan-fork` v0.5.1 — planning mode extension (local fork of `pi-plan`)
  - `pi-mission-control` v0.1.2 — mission command + dashboard package, now locally forked in this repo for workflow customization
  - `@ifi/pi-mission-gate` v0.1.0 — blocks mission approvals until review-plan runs
  - pi `ExtensionAPI` — used by all `.ts` extension files
- **No build step** — extensions are loaded by pi directly as TypeScript source

## Structure

```
pi-mods/
├── bin/
│   ├── pi-sync          # Main sync CLI (Bash) — two-way sync between repo and ~/.pi/agent
│   └── README.md
├── pi-customizations/   # Tracked source-of-truth for all live ~/.pi/agent customizations
│   ├── config/          # Flat config files → synced to ~/.pi/agent/ root
│   │   ├── AGENTS.md            # User-wide pi agent instructions (this file's upstream)
│   │   ├── models.json          # Custom model provider (CodexMax) with GPT-5.x models
│   │   ├── mcp.json             # MCP server config
│   │   ├── auto-complexity.json # Auto-complexity routing tuning state + history
│   │   ├── auto-complexity-routes.jsonl  # Route decision log
│   │   ├── PLAN.prompt.md       # /plan prompt template
│   │   └── GLOSSARY.md          # Shared vocabulary for agent/human conversation
│   ├── extensions/      # Pi extension files → ~/.pi/agent/extensions/
│   │   ├── sound-on-agent-done.ts   # Plays a random repo-tracked MP3 on interactive agent completion
│   │   └── superset-hooks.ts        # Superset terminal working-indicator integration
│   ├── packages/        # Local pi packages (installed separately)
│   │   ├── pi-plan/             # Planning mode extension — fork of @ifi/pi-plan
│   │   ├── pi-mission/          # Mission approval gate extension
│   │   └── pi-mission-control/  # Mission command + dashboard package local fork
│   ├── prompts/         # Prompt templates → ~/.pi/agent/prompts/
│   │   └── taste-it.md
│   ├── skills/          # Custom skill overrides → ~/.pi/agent/skills/
│   │   ├── cleanup-help/
│   │   ├── finish-up/
│   │   ├── pi/
│   │   ├── refine/
│   │   ├── review-plan/
│   │   └── troubleshoot-iterate/
│   ├── sounds/          # Local sound assets → ~/.pi/agent/sounds/ (MP3s gitignored, synced live)
│   │   └── README.md
│   ├── test-utils/      # Shared package-local test helpers (Vitest harnesses, mocks)
│   │   └── extension-runtime-harness.js
│   └── themes/          # Pi TUI themes → ~/.pi/agent/themes/
│       ├── pi-blue-terminal.json
│       └── pi-vaporwave-black-gray.json
├── themes/              # Additional themes (superset variants, extras)
│   ├── pi-blue-terminal.json
│   ├── pi-cool-blue.json
│   ├── PI-THEME-NOTE.md
│   └── superset/
├── .pi-sync/
│   └── state.tsv        # Baseline hashes tracking repo ↔ live sync state
└── .pi/
    ├── agents/supervisor.md
    ├── auto-complexity-routes.jsonl
    └── taskplane.json
```

## Commands

| Action | Command |
|--------|---------|
| Check sync status | `bin/pi-sync status` |
| Smart two-way sync | `bin/pi-sync sync [logical-path]` |
| Push repo → live | `bin/pi-sync push [logical-path]` |
| Pull live → repo | `bin/pi-sync pull [logical-path]` |
| Start tracking a live item | `bin/pi-sync add <live-path>` |
| Stop tracking | `bin/pi-sync rm <logical-path>` |
| Show diff | `bin/pi-sync diff [logical-path]` |
| Force resolve conflict | `bin/pi-sync resolve <path> --repo\|--live` |
| Discover/assign webapp ports | `bin/dev-ports scan /Users/michael/Projects/Code` |
| List assigned webapp ports | `bin/dev-ports list` |
| Get one repo's assigned port | `bin/dev-ports ensure /path/to/repo` |
| Show active package sources | `jq '.packages' ~/.pi/agent/settings.json` |
| Install upstream pi-plan package | `cd pi-customizations/packages/pi-plan && node install.mjs` |
| Test local pi-plan fork | `cd pi-customizations/packages/pi-plan && npm test` |
| Install pi-mission package explicitly | `pi install ./pi-customizations/packages/pi-mission` |
| Point live Mission Control at local fork | `jq '.packages' ~/.pi/agent/settings.json` then replace `npm:pi-mission-control` with the repo path |

No build, test, or lint commands — this repo has no test runner configured at the root.

## Package source of truth / precedence

When a pi feature comes from a package, there may be multiple copies on disk at once:

1. the repo source-of-truth under `pi-customizations/packages/<name>/`
2. the live package wiring in `~/.pi/agent/settings.json` → `packages[]`
3. upstream or previously installed copies under global `node_modules` / pi package locations

Debugging rule: **treat `~/.pi/agent/settings.json` as the authority for what pi actually loads.**

- If `packages[]` contains an absolute local path like `/Users/michael/Projects/Code/pi-mods/pi-customizations/packages/pi-plan`, pi is loading the repo copy directly.
- In that case, editing `~/.nvm/.../node_modules/@ifi/pi-plan` will not affect the live behavior.
- `pi-sync` does **not** track `settings.json`, so package activation/source selection is a separate check from normal sync status.
- For this setup, check local-path packages first — especially `pi-plan/`, `pi-mission/`, and `pi-mission-control/` — before assuming the npm package is active.

## Conventions

- **Logical paths** for sync: `config/<file>`, `skills/<name>`, `extensions/<file>`, `prompts/<file>`, `themes/<file>`, `sounds/<file>`
- Extensions are `.ts` files loaded directly by pi — no compilation needed
- All pi extension files export a default function `(pi: ExtensionAPI) => void`
- Config files in `pi-customizations/config/` map flat to `~/.pi/agent/` (not a subdirectory)
- Baseline hashes stored in `.pi-sync/state.tsv` (tab-separated: `logical \t repo_hash \t live_hash`)
- Skills track as whole directories; config tracks individual named files in `CONFIG_FILES` allowlist in `bin/pi-sync`

## Key Files

| File | Purpose |
|------|---------|
| `bin/pi-sync` | The entire sync system — read this before modifying any tracked path |
| `pi-customizations/config/AGENTS.md` | User-wide pi instructions (upstream of `~/.pi/agent/AGENTS.md`) |
| `pi-customizations/config/models.json` | Registers CodexMax provider with GPT-5.x model family |
| `pi-customizations/extensions/superset-hooks.ts` | Superset terminal integration (no-op outside Superset) |
| `pi-customizations/extensions/sound-on-agent-done.ts` | Audio feedback on agent completion |
| `pi-customizations/config/auto-complexity.json` | Auto-complexity tuning history and current overlay state |
| `pi-customizations/packages/pi-plan/` | Planning-mode fork with its own `package.json` and tests |
| `pi-customizations/packages/pi-mission/` | Mission approval gate package |
| `pi-customizations/packages/pi-mission-control/` | Local Mission Control fork for `/mission` command behavior |
| `pi-customizations/test-utils/extension-runtime-harness.js` | Shared local test harness for extension event/tool tests |
| `.pi-sync/state.tsv` | Sync baseline — do not edit manually |

## What to Avoid

- **Do not edit files under `~/.pi/agent/` directly** if they are tracked here — edit the repo copy and run `pi-sync sync` or `pi-sync push`
- **Do not add config files to `pi-customizations/config/` without also adding them to `CONFIG_FILES` in `bin/pi-sync`** — they won't be tracked or synced otherwise
- **Do not run `pi-sync push` blindly** — use `pi-sync status` first to understand drift; prefer `pi-sync sync` for conflict-aware operation
- **Do not edit `.pi-sync/state.tsv` manually** — it's maintained by `pi-sync` and corruption breaks conflict detection
- **Do not add a build system** without updating this file — extensions intentionally load as raw TypeScript

## Notes

- **Two AGENTS.md files:** `AGENTS.md` (this file, project-level) and `pi-customizations/config/AGENTS.md` (user-wide pi instructions synced to `~/.pi/agent/AGENTS.md`). They are different things.
- **Custom provider slot:** `pi-customizations/config/models.json` can register extra providers when needed; it is currently empty.
- **Auto-complexity:** Routing tiers are `simple → gpt-5.4-mini`, `moderate → gpt-5.3-codex`, `complex → gpt-5.4`. Tuning history is preserved in `auto-complexity.json`.
- **Superset integration:** `superset-hooks.ts` is a no-op outside Superset; detects via `SUPERSET_TERMINAL_ID / SUPERSET_TAB_ID / SUPERSET_PANE_ID` env vars.
- **Sound extension:** reads MP3 files from `pi-customizations/sounds/` in the repo, syncs them to `~/.pi/agent/sounds/`, and only chimes for interactive runs (`ctx.hasUI !== false`).
- **Webapp dev ports:** `bin/dev-ports` stores a machine-local registry at `~/.pi/agent/dev-ports.json`, assigns stable per-repo ports starting at `5173`, and lets agents/users see which assigned ports are currently listening.
- **pi-plan fork:** sourced from `github.com/ifiokjr/oh-pi`. Has its own package-local Vitest suite under `tests/`; run it from `pi-customizations/packages/pi-plan/` with `npm test`.
- **pi-mission-control fork:** starts from the installed `pi-mission-control` package, but the intended long-term source of truth is now `pi-customizations/packages/pi-mission-control/` once `~/.pi/agent/settings.json` points at that repo path.
