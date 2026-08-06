# Glossary

Last edited: 2026-05-27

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
- **Where:** `extensions/discuss-mode.ts`, live slash command `/discuss`
- **Meaning:** a conversational workshop state where Pi stays in collaborative brainstorming mode, but can still use a small allowlist of read-only inspection and research tools when they directly clarify the discussion.
- **Aliases:** workshop mode, spitball mode, idea jam
- **Notes:** `/discuss` toggles the mode on or off and posts a structured summary when it ends. `/discuss <text>` also forwards that text as the first workshop message. When it ends in interactive mode, it can now hand the summary forward into `/plan` or `/mission`. Mutating and execution-heavy tools stay blocked during discuss mode.

### Active package source
- **Where:** `~/.pi/agent/settings.json` → `packages[]`, plus `pi-customizations/packages/`
- **Meaning:** the package Pi actually loads is the one referenced by the live `packages[]` list, not whichever copy also happens to exist in global `node_modules`.
- **Aliases:** active package, live package, source-of-truth package
- **Notes:** `pi-sync` does not track `settings.json`, so package-source debugging starts with the live settings file before patching any package copy.

### Canonical plan file
- **Where:** `pi-customizations/packages/pi-plan/flow.ts`, `index.ts`, `prompts.ts`, plan-mode tool `set_plan`
- **Meaning:** the single active plan file for the current `/plan` run; `set_plan` writes here even if older sibling plan files still exist nearby.
- **Aliases:** active plan file, current plan file
- **Notes:** when `/plan` starts fresh from a session that already has a saved plan, it now stays on the current session branch but rotates to a new timestamped canonical plan file. Prompt/context text should reference this path, not stale earlier siblings. On exit, plan mode can now hand this file forward into `/mission` so downstream mission work knows which planning artifact to read.

### Execution mode
- **Where:** `pi-customizations/config/AGENTS.md`, `pi-customizations/config/PLAN.prompt.md`, `pi-customizations/skills/mission-*`
- **Meaning:** the planning-time risk classification for implementation work: `Fast`, `Standard`, or `High-risk`. It determines how much PRD structure, approval gating, validation strictness, and evidence the agent must provide.
- **Aliases:** work mode, risk mode, execution path
- **Notes:** default to `Standard`, escalate after inspection if risk is higher than expected, and do not de-escalate without saying why. Mixed-risk work should usually use the highest justified mode unless the risky portion can be cleanly isolated.

### Refine skill
- **Where:** `pi-customizations/skills/refine/SKILL.md`
- **Meaning:** an anti-reversion hardening pass that protects an important behavior, feature, workflow, or shared term by updating canonical docs, improving discoverability, removing contradictory stale material, and adding or updating Playwright regression coverage.
- **Aliases:** anti-reversion pass, harden-the-change pass, lock-it-in pass
- **Notes:** prefer existing source-of-truth docs over parallel writeups, retire old wording/behavior instead of leaving both paths around, and make the Playwright coverage fail for the old behavior.

### Dev port registry
- **Where:** `<pi-mods>/bin/dev-ports`, `pi-customizations/config/AGENTS.md`, `pi-customizations/extensions/sound-on-agent-done.ts`
- **Meaning:** the machine-local registry that assigns one stable dev-server port to each local webapp repo, starting at 5173 and incrementing upward.
- **Aliases:** repo port map, assigned webapp port, stable dev port
- **Notes:** agents should call `bin/dev-ports ensure <repo>` before starting a local webapp, bind the server to `0.0.0.0`, and pass that exact port into the framework command instead of assuming the default port is free. When interactive code-writing turns finish in a registered webapp repo, Pi now surfaces the matching local URL (`http://127.0.0.1:<port>`) in the UI. When outside the `pi-mods` repo, resolve the real checkout path first instead of assuming a machine-specific absolute path.

### Civitai authorized download
- **Where:** `pi-customizations/skills/civitai-red-download/`
- **Meaning:** a repeatable Pi skill that resolves a pasted Civitai.red model or version URL and downloads a selected model file only with the user’s official `CIVITAI_API_TOKEN`.
- **Aliases:** Civitai downloader, Civitai.red download skill
- **Notes:** it uses only Civitai API metadata plus the authorized download endpoint; it never stores or logs tokens, automates login, reuses browser sessions, scrapes pages, or works around authorization and availability controls.

### Mission umbrella command
- **Where:** `pi-customizations/packages/pi-mission-control/src/index.ts`, live slash command `/mission`
- **Meaning:** the single top-level mission entrypoint that should accept the user's build/fix/solve goal directly, prompt for one when omitted in interactive mode, and hand that kickoff into the orchestrator without a separate `/mission init` message hop.
- **Aliases:** mission kickoff command, mission entrypoint
- **Notes:** `/mission dashboard` preserves the older board-first flow, while `/discuss` and `/plan` can hand off by sending one `/mission ...` message with kickoff context embedded in the args.

### Workflow mode rail
- **Where:** `pi-customizations/extensions/workflow-modes.ts`, bottom-left below-editor widget
- **Meaning:** the always-visible shortcut rail for `/plan`, `/discuss`, and `/mission`, with the currently active workflow mode highlighted.
- **Aliases:** mode shortcuts, bottom-left modes, workflow shortcuts
- **Notes:** these workflow modes are treated as mutually exclusive for user-typed slash commands. Starting a different one while another is active shows a warning and tells the user to exit or clear the active mode first. Re-invoking the already-active command is still allowed so users can toggle or inspect that same mode.

### Proof before handoff
- **Where:** `pi-customizations/config/AGENTS.md`, `pi-customizations/config/PLAN.prompt.md`, `pi-customizations/packages/pi-plan/prompts/PLAN.prompt.md`, `pi-customizations/skills/mission-orchestrator/SKILL.md`
- **Meaning:** a deliverable contract that forbids evidence-free completion claims for non-trivial work; agents must validate behavior and attach concrete proof before calling work ready.
- **Aliases:** proof bundle, evidence-backed handoff, ready-for-review contract
- **Notes:** preferred status language is `implemented`, `ready for review`, or `blocked`. For UI or behavioral work, `ready for review` should include a filled `Screenshot:` or `Playwright:` section with a real artifact. If runtime verification is expected and missing without a real blocker, the work is not ready.
