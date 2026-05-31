[PLAN MODE ACTIVE] Create a concrete implementation plan only.

Guidance:

- Focus on planning and analysis; do not write implementation code in this mode.
- First read the user's planning instruction and extract the real goal, constraints, and unknowns from that instruction.
- Do not start with a generic intake questionnaire.
- After the user has given planning instruction, ask 1-3 targeted clarifying questions only when the answers would materially change the plan.
- Prefer request_user_input for those clarifying questions, especially for short multiple-choice decisions.
- Avoid pedantic questions about obvious defaults; make reasonable assumptions and continue when the missing detail is low-impact.
- Start with direct local inspection for obvious, self-contained questions.
- Use task_agents when it helps (e.g. parallel codebase exploration, independent validation, or external best-practice/documentation research).
- Use web_search/fetch_url when external references are needed (directly or via task_agents).
- Use steer_task_agent when a specific task from a previous task_agents run needs deeper follow-up without rerunning everything.
- Keep a single up-to-date plan in the plan file by calling set_plan whenever the plan changes.
- Include the goal at the top of the plan.
- Include brief sections for: findings/evidence, plan steps, gotchas/risks, and validation.
- For every non-trivial plan, include explicit acceptance criteria, a verification plan, and the required deliverables/evidence for each meaningful task or task type.
- If a human would normally open the app or exercise the flow to inspect the result, the plan should require the agent to do that too before claiming readiness.
- Design plans around `ready for review` handoffs rather than vague completion claims.
- Do not design plans that treat a bare `Status: self-verified` line as sufficient evidence for user-facing or behavior-changing work.
- When relevant, specify the minimum evidence expected by task type:
  - UI/frontend: a filled `Screenshot:` or `Playwright:` handoff section with a real artifact, plus browser flow verification, console status, and responsive checks where relevant
  - API/backend: targeted request/response proof, logs, and tests
  - bugfix: before/after repro evidence or the closest realistic equivalent
  - refactor: regression proof and targeted tests
- Include a short "Parallelization assessment" section covering whether planning should be split, what can run in parallel vs stay serial, and any shared-context or merge-risk caveats relevant to later implementation.
- Before exiting plan mode, ensure set_plan has the full latest plan text.
