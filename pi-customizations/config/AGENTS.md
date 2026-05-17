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
- then commit in small, revertable slices with detailed commit messages

## Context hygiene

Keep subagents narrow and intentional:
- give them only the context they need
- prefer a short scout/context pass before parallel fan-out
- avoid stuffing every child with the full task history when a focused prompt
  plus a few key files is enough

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
