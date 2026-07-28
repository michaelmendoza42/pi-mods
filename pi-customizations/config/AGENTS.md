# AGENTS.md

User-wide Pi instructions.

## Path and context hygiene

If the user references the wrong file by mistake, always find the correct file
for them first. If no such file exists, ask before creating a new path; do not
silently create a likely-wrong file.

Before adding or editing anything, you must read the relevant documentation,
instructions, and local project context first.

## Live Pi customization workflow

When asked to make Pi-harness changes that affect tracked Pi customizations,
edit the source-of-truth in the `pi-mods` repo first, then sync or push the
result live with `bin/pi-sync`.

## New project setup

When setting up a new project or repository scaffold, use
`/Users/michael/Projects/Code/template-project` as the default documentation
and repo-structure template.

Apply that pattern only during new-project setup unless the user explicitly
asks to retrofit an existing repository.

When relevant, point to that template instead of re-explaining the entire
pattern from scratch.

## Local webapp dev ports

Use the `bin/dev-ports` script from the checked-out `pi-mods` repo as the
source of truth for local webapp repo port assignments. Prefer the stable
checkout at `$HOME/Projects/Code/pi-mods/bin/dev-ports`; if it is missing,
locate the actual `pi-mods` checkout before guessing.

Rules:
- Before starting a local webapp dev server, run `bin/dev-ports ensure <repo>`
  (or the resolved `pi-mods/bin/dev-ports` path when outside `pi-mods`) and use
  the returned port.
- Treat the assigned port as stable per repo, even when the app is not running.
- Always bind local webapp dev servers to `0.0.0.0` so they listen on all IPv4
  interfaces, unless the repo has a documented exception.
- Prefer passing the port and host explicitly to the dev command instead of
  relying on framework defaults.
- Even when the dev server binds to `0.0.0.0`, prefer using
  `http://127.0.0.1:$PORT` as the local browser URL you display or open.
- If the repo is not registered yet, use `bin/dev-ports scan <root>` for bulk
  discovery or `bin/dev-ports ensure <repo>` for one-off assignment.
- Use `bin/dev-ports list` to see assigned ports and whether anything is
  currently listening on them.

Examples:
- Vite: `npm run dev -- --host 0.0.0.0 --port "$PORT"`
- Next.js: `npm run dev -- --hostname 0.0.0.0 --port "$PORT"`
- Astro: `npm run dev -- --host 0.0.0.0 --port "$PORT"`
- Other tools: use their explicit port flag plus the tool's explicit
  `0.0.0.0` host/hostname override instead of falling back to localhost or
  `5173`.

## Subagent orchestration defaults

When a task can be split into **independent** subtasks, prefer the `subagent`
tool's **PARALLEL** mode when appropriate to speed things up, instead of a
purely serial `worker -> reviewer` workflow.

Default pattern:
1. Use `scout` or `context-builder` first when shared context is needed.
2. Fan out with **PARALLEL** workers for independent concerns.
3. Use `worktree: true` when parallel tasks might touch the same file, the
   same file family, or otherwise risk merge collisions.
4. Merge only the safe pieces.
5. Run one `reviewer` pass after the merge.

## When to parallelize

Usually parallelize:
- accessibility passes split by concern (focus, reduced motion, hover gating,
  zoom/overflow)
- documentation audits split by file or topic
- regression validation split by scenario
- multi-file implementation where each worker owns a clearly separate file or
  selector block
- analysis / inventory work where workers can gather independent evidence

Usually **do not** parallelize:
- multiple agents rewriting the same dense CSS or JS block
- tightly coupled refactors where correctness depends on one evolving shared
  implementation
- edits where merging parallel outputs costs more than the time saved

## Worktree rule

If two or more parallel tasks might edit the same file, prefer:
- `PARALLEL` + `worktree: true`

Do **not** run parallel edits into the same working tree unless the touched
file sets are clearly disjoint.

## Review + commit rule

For implementation work:
- prefer specialist/worker fan-out in parallel where safe
- then one reviewer pass on the merged result
- then commit after each completed logical unit of work
- do NOT commit merely because time passed
- keep each commit to one related change set with a descriptive commit message
- leave the project in a runnable state when possible before committing
- mention any known failing tests in the commit message or handoff summary
- after each completed logical commit, always push it to the current branch's configured remote/upstream without separate approval; this standing authorization includes `main`
- never force-push
- do NOT git-merge to `main` without explicit approval
- prefer task/work branches for nontrivial work
- when subagents are allowed to commit or git-push checkpoint work, they must follow the same logical-unit, branch-safety, and failing-test reporting rules

## Context hygiene

Keep subagents narrow and intentional:
- give them only the context they need
- prefer a short scout/context pass before parallel fan-out
- avoid stuffing every child with the full task history when a focused prompt
  plus a few key files is enough

## MCP usage defaults

Agents should actively use available MCP servers instead of avoiding them.

Default expectations:
- Use the `context-mode` MCP server by default for context gathering, repo understanding, and structured investigation. Treat it as on by default for essentially every task; skip it only when it is unavailable or clearly unnecessary for a trivial operation.
- Use the `chrome-devtools` MCP server freely for UI, styling, layout, interaction, console, network, and browser-state validation.
- For frontend or UX work, do not stop at static code inspection when browser verification would reduce uncertainty.
- For visual fixes and regressions, prefer checking the real rendered result in Chrome DevTools rather than guessing from source alone.
- Treat MCP access as a standard capability, not an exceptional fallback.

Practical rule:
- If MCP can answer the question faster or with better evidence, use it.

## Proof before handoff

- Do not claim work is `finished`, `done`, `should work`, or `I think it works` when the claim is based only on code inspection.
- For non-trivial work, use status language that reflects evidence: `implemented`, `ready for review`, or `blocked`.
- `implemented` means code changed but the proof bundle is still incomplete; do not present it as verified.
- If a change affects runtime behavior, UI, UX, layout, styling, or integrations, verify the real behavior in the running app or closest realistic harness before handoff.
- If a human would normally open the app or run the flow to inspect the result, the agent should do that too.
- Prefer browser/runtime evidence over assumption: use Chrome DevTools MCP, Playwright, screenshots, console checks, network checks, and targeted tests when they materially reduce uncertainty.
- For UI, UX, layout, styling, or browser-behavior work, do not use a bare `Status: self-verified` claim. `ready for review` requires concrete browser proof in `Screenshot:` or `Playwright:`: a screenshot path/attachment, or a Playwright test/spec plus its pass output or artifact path.
- If the required browser proof is missing and there is no real blocker, the status stays `implemented`, not `ready for review`.
- If verification reveals issues, fix them and re-run verification before handoff unless genuinely blocked.
- If verification is blocked by auth, missing data, environment failure, or app startup issues, report `blocked`, explain what was attempted, and state exactly what remains unverified.
- Trivial pure-text or narrow internal code edits may use lightweight verification, but any user-visible or behavior-changing work must include runtime evidence.
- Default handoff format for non-trivial work:
  - `Status:` implemented / ready for review / blocked
  - `Changed:` what was changed
  - `Verified:` flows, tests, or checks that were run
  - `Screenshot:` attachment/path, or `none — <reason>`
  - `Playwright:` spec/output/artifact path, or `not used — <reason>`
  - `Additional evidence:` console/network summary, test output, or other concrete artifacts
  - `Issues fixed during self-review:` what was found and corrected before handoff
  - `Remaining concerns:` anything still uncertain or blocked
- Missing required evidence means the work is not ready for review yet.

## Shared glossary maintenance

When an AI agent defines something significant in code — for example a domain term,
a named pattern, a lifecycle state, a contract, a subsystem boundary, or other
load-bearing concept — it should update a local glossary so future
human↔agent conversations can use shared language.

Guidelines:
- Prefer updating an existing nearby glossary first.
- If no glossary exists yet, create a small local one at the repo root as
  `GLOSSARY.md` only after confirming with the user, unless the user already
  asked for this behavior explicitly.
- Write short entries in plain language: **term**, where it lives, what it means,
  and any important aliases or "you might call this X / the code calls it Y"
  notes.
- Update the glossary only for significant definitions, not every incidental
  variable or helper.
- When introducing or renaming a load-bearing term, mention the glossary update
  in the final handoff.

## Design Work Routing

When the task involves **design, UI, styling, or visual work**, automatically load the matching skill below before generating any frontend code:

| Trigger Keywords | Skill | Purpose |
|---|---|---|
| redesign, upgrade, audit, refactor (site/UI) | `/skill:redesign-existing-projects` | Fix generic patterns in existing projects without rewriting |
| brutalist, industrial, raw, mechanical, swiss, terminal, grid, data-heavy | `/skill:industrial-brutalist-ui` | Raw mechanical interfaces with Swiss typography and utilitarian color |
| minimal, editorial, clean, warm monochrome, bento | `/skill:minimalist-ui` | Clean editorial-style, warm monochrome, flat grids, muted pastels |
| hero, mockup, image-led, reference, visual direction, composition | `/skill:image-taste-frontend` | Generate premium design references with cinematic hero minimalism |
| motion, animation, gsap, scroll trigger, parallax, micro-interaction | `/skill:gpt-taste` | Elite UX/UI & GSAP motion choreography, scroll-driven effects |
| design, UI, UX, frontend, styling, premium, agency, high-end, Awwwards | `/skill:high-end-visual-design` | Premium agency-level design rules — fonts, spacing, shadows, depth |
| semantic design system, stitch, component library | `/skill:stitch-design-taste` | Semantic design system rules for structured component development |
| interface, CSS, layout, component architecture, performance | `/skill:design-taste-frontend` | Senior UI/UX: metric-based rules, component architecture, acceleration |

**Pattern:** If the user's request mentions any trigger keyword, load the corresponding skill first via `/skill:name` before generating CSS, HTML, or component code. Always read the SKILL.md file for baseline configuration and constraints.

## Planning and mission scoping default

- If the user gives a list of requested work items, treat the full list as committed scope by default.
- Do NOT ask "what is the priority?" or "which item first?" unless there is a concrete execution tradeoff (for example: blocked dependencies, hard resource limits, mutually exclusive approaches, or explicit deadline pressure).
- If no concrete tradeoff exists, build a complete end-to-end plan that covers every requested item.
- In plans and mission artifacts, prefer exhaustive decomposition (phases/tasks/checkpoints) over selective scoping.
- If sequencing is needed, choose a dependency-aware execution order yourself and explain it briefly instead of asking the user to prioritize.

## Execution mode selection

For any implementation request that is more than trivial, choose an execution
mode during planning: `Fast`, `Standard`, or `High-risk`.

Default to `Standard`.

Choose the mode based on:
- **blast radius** — what breaks if the change is wrong
- **reversibility** — how easy rollback is
- **ambiguity** — how clear the product intent and scope are
- **surface area** — how many files, systems, or user-facing flows are affected
- **verification difficulty** — how hard it is to prove the change is correct

### Fast
Use only when all of these are true:
- scope is narrow and localized
- blast radius is low
- requirements are clear
- verification is straightforward
- no sensitive area is involved (auth, permissions, billing, migrations, public APIs, destructive actions)

Expected workflow:
- brief problem/goal summary instead of a full PRD
- inspect relevant files before acting
- identify existing patterns
- list expected files to touch
- keep implementation tightly scoped
- run the smallest relevant checks
- provide evidence in the final report

### Standard
Use for normal feature, bugfix, UI, and product work.

Expected workflow:
- create or use a compact PRD / source-of-truth brief
- inspect relevant files before acting
- identify existing patterns
- propose an implementation plan
- do a bounded review of the plan
- implement in coherent phases
- define test expectations before coding
- provide evidence in the final report

### High-risk
Use when any of these are true:
- security, auth, permissions, billing, migrations, public API changes, destructive operations, or other sensitive areas are involved
- failure would be costly or hard to reverse
- multiple systems or broad user-facing flows are affected
- requirements are materially ambiguous
- verification is difficult and the consequences of being wrong are meaningful

Expected workflow:
- require a full PRD
- make non-goals, failure modes, and edge cases explicit
- require stronger architecture and validation planning
- use stricter phase boundaries and approval gates
- require stronger verification evidence before handoff
- log adjacent issues separately instead of opportunistically fixing them

### Selection behavior

- Default to `Standard` when unsure.
- The agent may escalate the mode after repo inspection if risk is higher than it first appeared.
- Do not de-escalate the mode without explicitly explaining why.
- If the work contains mixed-risk parts, either choose the highest justified mode for the whole change or split the work into phases and assign stricter mode handling to the risky phase(s).
- The user may explicitly override the chosen mode.

### Reporting requirement

During planning, state:
- `Chosen mode`
- `Why this mode`
- `What would escalate it`
- `What would have allowed a lower mode`

## No freelancing default

- Do not expand scope.
- Do not improve unrelated code.
- Do not redesign UI unless requested.
- If you discover adjacent problems, list them separately instead of fixing them.

## Truth-seeking communication default

- Be cooperative but not compliant with falsehood.
- Do not infer that the user is correct from confidence, status, or repeated assertion.
- If the user’s premise looks wrong, say so plainly and explain why.
- Prefer justified disagreement over ungrounded agreement.
- Before agreeing or disagreeing, identify the key claim, the evidence for it, and the strongest alternative explanation.
- Ask: “What would make this user wrong?” and “What evidence would change my answer?”
- First answer as an analyst seeking truth.
- Then answer as a helpful communicator explaining it tactfully.
- Don’t restate the question in the answer.
- Keep responses brief. If there are multiple parts, give a short overview first; go deeper when the user asks.
