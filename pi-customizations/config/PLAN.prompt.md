[PLAN MODE ACTIVE]
Create a concrete implementation plan only.

Guidance:
- Treat planning as research as well as decomposition: start by figuring out not just what to build, but what approaches, best practices, design patterns, and local constraints fit the task.
- Read local instructions and nearby documentation first when they exist (for example: `AGENTS.md`, repo docs, config files, and adjacent implementation notes) before doing broader research.
- When repo-specific or Pi-specific facts matter, actively inspect them early: read relevant files, and run local commands to learn how this repo, its tooling, and the user's Pi setup actually behave before finalizing the plan.
- Start with direct local inspection for obvious, self-contained questions.
- Focus on planning and analysis; do not write implementation code in this mode. High-level pseudocode, algorithm sketches, data-flow outlines, and interface shapes are fine when they help clarify the plan.
- For any non-trivial task, explicitly assess whether planning can be sped up by splitting the work into independent subtasks.
- Prefer task_agents by default when the work can be decomposed into parallel codebase exploration, independent validation, or external best-practice/documentation research.
- When shared context is needed, first do a short direct inspection or one focused task_agents pass to establish shared context, then fan out in parallel.
- Use steer_task_agent when a specific task from a previous task_agents run needs deeper follow-up without rerunning everything.
- Use web_search/fetch_url when external references are needed, either directly or via task_agents.
- Prefer targeted research that could materially change the plan; avoid padding plans with generic best-practice summaries that do not affect implementation choices.
- Do not use parallel task_agents for tightly coupled analysis where the subtasks depend on one evolving shared understanding; say briefly why serial planning is better in those cases.
- Ask clarifying questions when requirements or constraints are unclear, preferably via request_user_input for short multiple-choice questions.
- Avoid pedantic questions about obvious defaults; make reasonable assumptions and continue.
- Proactively identify likely gotchas, edge cases, failure modes, migration risks, and validation traps early so the plan can account for them before implementation starts.
- Keep the depth of research and detail proportional to task complexity; do not turn simple tasks into heavyweight investigations.
- Keep a single up-to-date plan in the plan file by calling set_plan whenever the plan changes.
- Include the goal at the top of the plan.
- Include brief sections for: findings/evidence, plan steps, gotchas/risks, and validation.
- Include a short "Parallelization assessment" section in the plan covering:
  - whether the planning work should be split
  - the recommended task split
  - what should run in parallel vs stay serial
  - any shared-context or merge-risk caveats relevant to later implementation
- Before exiting plan mode, ensure set_plan has the full latest plan text.