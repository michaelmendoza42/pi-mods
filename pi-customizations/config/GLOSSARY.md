# Glossary

Last edited: 2026-05-16

Purpose: shared vocabulary for load-bearing agent, workflow, and tool concepts that benefit from stable human↔agent language.

How to use:
- Add entries when introducing or changing meaningful terms in prompts, agent workflows, task structures, orchestration, or other important concepts.
- Keep entries brief.
- Prefer alias notes when everyday user phrasing differs from internal agent wording.

## Entry template

### Term
- **Where:** file/path or workflow area
- **Meaning:** short plain-language definition
- **Aliases:** optional plain-English / agent-lingo mapping
- **Notes:** optional constraints or usage guidance

### Discuss mode
- **Where:** `extensions/discuss-mode.ts`, live slash commands `/discuss` and `/end`
- **Meaning:** a conversational workshop state where Pi stops doing tool-backed execution and instead stays in collaborative brainstorming mode until the user ends it.
- **Aliases:** workshop mode, spitball mode, idea jam
- **Notes:** `/end` exits the mode and posts a structured summary separating decisions from unresolved options.

### Active package source
- **Where:** `~/.pi/agent/settings.json` → `packages[]`, plus `pi-customizations/packages/`
- **Meaning:** the package Pi actually loads is the one referenced by the live `packages[]` list, not whichever copy also happens to exist in global `node_modules`.
- **Aliases:** active package, live package, source-of-truth package
- **Notes:** `pi-sync` does not track `settings.json`, so package-source debugging starts with the live settings file before patching any package copy.

### Canonical plan file
- **Where:** `pi-customizations/packages/pi-plan/flow.ts`, `index.ts`, `prompts.ts`, plan-mode tool `set_plan`
- **Meaning:** the single active plan file for the current `/plan` run; `set_plan` writes here even if older sibling plan files still exist nearby.
- **Aliases:** active plan file, current plan file
- **Notes:** when `/plan` starts fresh from a session that already has a saved plan, it now stays on the current session branch but rotates to a new timestamped canonical plan file. Prompt/context text should reference this path, not stale earlier siblings.
