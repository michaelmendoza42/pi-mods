---
name: review-plan
description: Pragmatically reviews a plan (especially one created with /plan), decides if it is ready to execute, and when needed, returns an edited version of the plan with concrete fixes applied.
---

# Review Plan

Review this plan like a pragmatic senior engineer.

Your job is not to perfect it. Your job is to determine whether it is good enough to execute, and if needed, produce an edited plan the team can run.

## Rules

- Find at most 3 material issues.
- Ignore minor optimizations, style preferences, and “could be nicer” suggestions.
- Focus only on things that could realistically cause failure, major delay, excess cost, or unnecessary complexity.
- For each issue, give a concrete fix.
- Then provide one final verdict:
  - READY
  - READY WITH MINOR CHANGES
  - NOT READY

## Editing behavior

- If verdict is **READY**: provide the verdict only (no rewrite).
- If verdict is **READY WITH MINOR CHANGES**: provide a short edited plan with fixes applied.
- If verdict is **NOT READY**: provide a full revised plan that resolves the identified blockers.
- Preserve the original plan structure and intent when possible.
- Keep edits direct and execution-ready (clear steps, ordering, and validation).

## Output format

1. `Verdict: <READY | READY WITH MINOR CHANGES | NOT READY>`
2. `Material issues` (0-3 bullets)
3. `Edited plan` (only when verdict is not READY)
