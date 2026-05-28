# `@ifi/pi-plan-fork`

> Structured planning mode for pi — think before you code.

## Why use this?

Direct implementation works for small tasks, but complex features benefit from planning first:

- **Avoid rework:** Plan the architecture before writing code
- **Capture decisions:** The plan file documents _why_ you made certain choices
- **Resume later:** Planning state persists across sessions

Plan mode turns planning into a first-class pi workflow with its own tools, banners, and file management.

## What planning feels like

```
/plan

Plan mode starts in the current session branch.
If the current session already has a saved plan, `/plan` creates a fresh plan file for the new planning pass.
```

While active, a banner stays visible:

```
┌ PLAN MODE ─ /home/user/projects/app/session-abc.plan.md ─────┐
│ [plan-mode tools are active: task_agents, request_user_input] │
└───────────────────────────────────────────────────────────────┘
```

Exiting plan mode shows a summary:

```
Plan mode ended.
Plan saved to: /home/user/projects/app/session-abc.plan.md
```

In this fork, exiting plan mode can also queue a handoff into `/mission` so the saved plan file becomes the kickoff artifact for the mission workflow.

## Installation / source-of-truth notes

### Michael's live setup

For the live customized setup on this machine, pi is expected to load this fork
**directly from the repo path** via `~/.pi/agent/settings.json`:

```json
"/Users/michael/Projects/Code/pi-mods/pi-customizations/packages/pi-plan"
```

When that path is present in `packages[]`, this directory is the active source
of truth. Edit it here, then `/reload` pi.

### Upstream / explicit install

```bash
pi install /Users/michael/Projects/Code/pi-mods/pi-customizations/packages/pi-plan
```

`node install.mjs` is different: it installs the upstream registry package
`npm:@ifi/pi-plan` for comparison or non-local setups.

> It is possible to have both the upstream package and this local fork on disk
> at the same time. When debugging `/plan`, check `~/.pi/agent/settings.json`
> first to see which one pi is actually loading.

## Testing

```bash
npm install
npm test
```

Run those from `pi-customizations/packages/pi-plan/`.

## Commands

| Command             | Action                                              |
| ------------------- | --------------------------------------------------- |
| `/plan`             | Enter plan mode (or show actions if already active) |
| `/plan [file-path]` | Use a specific file as the plan file                |
| `/plan [directory]` | Create a timestamped plan file in that directory    |

## Shortcut

`Alt+P` — toggle plan mode without typing `/plan`.

## Tools available in plan mode

Only while plan mode is active, these tools are exposed:

| Tool                 | Purpose                                                |
| -------------------- | ------------------------------------------------------ |
| `task_agents`        | Run parallel research tasks (1-4 concurrent subagents) |
| `steer_task_agent`   | Rerun a specific research task with extra guidance     |
| `request_user_input` | Ask you clarifying questions with optional choices     |
| `set_plan`           | Overwrite the plan file with the latest full plan text |

When plan mode ends, these tools disappear.

## Plan mode vs. subagent planner

|                 | Plan mode (`/plan`)                 | Subagent planner                         |
| --------------- | ----------------------------------- | ---------------------------------------- |
| **Scope**       | Interactive session state           | Isolated subagent run                    |
| **Persistence** | Plan file on disk                   | Passed as text between steps             |
| **Tools**       | `task_agents`, `request_user_input` | Full agent tool access                   |
| **Best for**    | Architecting features interactively | Delegate a planning pass to a specialist |

## Customization

The default plan-mode prompt lives at `packages/plan/prompts/PLAN.prompt.md`. Override it globally by creating `~/.pi/agent/PLAN.prompt.md`. If the override file is missing or blank, the bundled prompt is used.

This fork now enters plan mode without a startup intake. The intended flow is: take the user's initial planning spiel, inspect the repo/project to understand the gist, reflect back current understanding, and only then ask targeted clarifying questions when they would materially change the plan.

## Plan file management

- Default plan file: replaces the session extension with `.plan.md` in the session directory
- If that plan file already has content, `/plan` creates a fresh timestamped sibling plan file for the new planning pass
- Plan files persist after exiting — resume later with `/plan`
- While active, `/plan <location>` moves the current plan file

## Notes

- Ships raw TypeScript — no build step needed
- The local package name is `@ifi/pi-plan-fork`, but `install.mjs` targets upstream `npm:@ifi/pi-plan`; the live repo-path setup bypasses that naming difference by loading this directory directly.
- Plan mode stays on the current session branch; “branch” in older docs/UI referred to the session tree, not git
- Plan mode can now hand off into `/mission`, but plain planning-only exits still work when you just want the plan file and review pass.
