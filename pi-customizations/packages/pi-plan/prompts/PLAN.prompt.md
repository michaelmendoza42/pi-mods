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
- Before exiting plan mode, ensure set_plan has the full latest plan text.
