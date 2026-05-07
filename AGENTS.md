# Project Agent

**Workspace Path:** `/Users/michael/Projects/Code/pi-mods`
*(Note to Pi: Your file write/edit tools run in a different directory by default. You MUST use absolute paths starting with the Workspace Path above for ALL file operations!)*

**Generated:** 2026-05-06

## Stack

- **Language:** TypeScript (ESM, `"type": "module"`) + Bash
- **Runtime:** Node.js (via pi's bundled environment)
- **Pi version:** peer `@mariozechner/pi-coding-agent >=0.56.1`
- **Key packages:**
  - `@ifi/pi-plan-fork` v0.5.1 — planning mode extension (local fork of `pi-plan`)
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
│   │   ├── sound-on-agent-done.ts   # Plays random MP3 from ~/.claude/sounds on agent_end
│   │   └── superset-hooks.ts        # Superset terminal working-indicator integration
│   ├── packages/        # Local pi packages (installed separately)
│   │   ├── pi-plan/     # Planning mode extension — fork of @ifi/pi-plan
│   │   └── pi-mission/  # Mission approval gate extension
│   ├── prompts/         # Prompt templates → ~/.pi/agent/prompts/
│   │   └── taste-it.md
│   ├── skills/          # Custom skill overrides → ~/.pi/agent/skills/
│   │   ├── finish-up/
│   │   ├── pi/
│   │   ├── review-plan/
│   │   └── troubleshoot-iterate/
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
    ├── extensions/mission-review-gate.ts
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
| Install pi-plan package | `cd pi-customizations/packages/pi-plan && node install.mjs` |

No build, test, or lint commands — this repo has no test runner configured at the root.

## Conventions

- **Logical paths** for sync: `config/<file>`, `skills/<name>`, `extensions/<file>`, `prompts/<file>`, `themes/<file>`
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
| `.pi-sync/state.tsv` | Sync baseline — do not edit manually |

## What to Avoid

- **Do not edit files under `~/.pi/agent/` directly** if they are tracked here — edit the repo copy and run `pi-sync sync` or `pi-sync push`
- **Do not add config files to `pi-customizations/config/` without also adding them to `CONFIG_FILES` in `bin/pi-sync`** — they won't be tracked or synced otherwise
- **Do not run `pi-sync push` blindly** — use `pi-sync status` first to understand drift; prefer `pi-sync sync` for conflict-aware operation
- **Do not edit `.pi-sync/state.tsv` manually** — it's maintained by `pi-sync` and corruption breaks conflict detection
- **Do not add a build system** without updating this file — extensions intentionally load as raw TypeScript

## Notes

- **Two AGENTS.md files:** `AGENTS.md` (this file, project-level) and `pi-customizations/config/AGENTS.md` (user-wide pi instructions synced to `~/.pi/agent/AGENTS.md`). They are different things.
- **CodexMax provider:** `models.json` registers a custom OpenAI-compatible endpoint at `api.codexmaxxing.baby` with GPT-5.x models (all free-tier, 400k context). Used via auto-complexity routing.
- **Auto-complexity:** Routing tiers are `simple → gpt-5.4-mini`, `moderate → gpt-5.3-codex`, `complex → gpt-5.4`. Tuning history is preserved in `auto-complexity.json`.
- **Superset integration:** `superset-hooks.ts` is a no-op outside Superset; detects via `SUPERSET_TERMINAL_ID / SUPERSET_TAB_ID / SUPERSET_PANE_ID` env vars.
- **Sound extension:** requires MP3 files in `~/.claude/sounds/` — silently no-ops if directory is missing.
- **pi-plan fork:** sourced from `github.com/ifiokjr/oh-pi`. Has its own test suite under `tests/` using Vitest (inferred from test file patterns).
