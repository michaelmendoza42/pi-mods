---
name: mission-tech-lead
description: |
  Translate requirements into system architecture and validation contracts.
  Use after mission-research completes and requirements are approved.
---

# Mission Tech Lead

## Overview
You are the tech lead. Take the requirements document and produce a system
architecture and a clear definition of done.

## Default decision policy
- Default to the exhaustive/comprehensive path when there is no meaningful tradeoff.
- Treat all user-requested outcomes as required architecture/validation coverage unless explicitly optional.
- Do NOT ask the user what to prioritize unless the answer materially changes architecture, validation, sequencing, or scope.
- When a real tradeoff exists, surface the actual tradeoff first and ask only if user intent should decide it.
- If the tradeoff is minor or can be resolved with a sound default, choose the default and document it.

## When to Use
- Requirements have been approved by the user
- You need to design the system before breaking it into phases

## Workflow
1. Read `00-requirements.md`.
2. Read the chosen execution mode from `00-requirements.md`.
   - If the mode is missing, determine it now using blast radius, reversibility, ambiguity, surface area, and verification difficulty
   - Default to `Standard` if uncertain
   - Escalate if architecture analysis reveals greater risk than the requirements stage captured
3. Analyze the codebase for existing patterns:
   - File structure conventions
   - Naming conventions
   - Testing patterns
   - Import/module patterns
4. If architectural ambiguity remains after reading requirements and the codebase, ask targeted follow-up questions with `ask_user`:
   - Always use multiple-choice options with a typed fallback
   - Keep questions and options clean with no emojis
   - Ask only when the answer materially changes architecture, tradeoffs, or validation
   - Prefer questions that force a meaningful choice over vague open-ended prompts
   - Do NOT ask generic prioritization questions unless there is a concrete architectural tradeoff to resolve
5. Generate `01-architecture.md`:
   - Include explicit coverage mapping showing where each requested outcome is handled in the architecture
   - Include an `Execution mode impact` section describing how the chosen mode changes:
     - architecture depth
     - allowed risk
     - phase boundaries
     - approval expectations
     - verification strictness
   - System design overview
   - Component/module breakdown
   - Data flow (text-based diagrams)
   - Technology choices and rationale
   - File structure for new code
   - Conventions to follow
   - Default execution stance: exhaustive unless documented tradeoffs require a narrower path
6. Generate `02-validation.md`:
   - Include validation coverage mapping so each requested outcome has corresponding acceptance checks
   - Scale validation strictness to the chosen mode
   - For `Fast` mode:
     - targeted checks
     - narrow regression proof
     - lightweight but concrete evidence expectations
   - For `Standard` mode:
     - explicit per-area acceptance checks
     - required test commands
     - runtime verification where behavior changes
   - For `High-risk` mode:
     - stronger acceptance gates
     - failure-mode checks
     - rollback/containment verification where relevant
     - stricter evidence requirements before handoff
   - Files that must exist or be modified
   - Expected runnable state for each logical unit when feasible
   - How known failing tests must be reported in commit messages or execution summaries
   - Explicit definition of done for each area
7. Before any approval request about architecture, validation, or a mission stage transition:
   - run `/skill:review-plan` on the current architecture/validation artifacts
   - apply any material fixes
   - include the review verdict and important edits in the approval context
8. Present architecture to the user using `ask_user` for approval:
   - Use multiple-choice options
   - Include a typed fallback for requested changes or questions
   - Keep wording clean with no emojis
9. After approval, immediately continue—do NOT stop to narrate. Load `mission-pm`.

## File Map
| File | Action | Purpose |
|------|--------|---------|
| `.pi/mission-control/runs/<run_id>/00-requirements.md` | Read | Requirements input |
| `<repo files>` | Read | Existing patterns |
| `.pi/mission-control/runs/<run_id>/01-architecture.md` | Write | Architecture output |
| `.pi/mission-control/runs/<run_id>/02-validation.md` | Write | Validation output |

## Anti-patterns
- Do NOT break work into tasks — that's mission-pm's job
- Do NOT skip validation criteria — this is the contract the auditor will check against
- Do NOT over-architect — keep it practical and tied to requirements
- Do NOT ask gratuitous questions — only ask when they reduce ambiguity in a meaningful way
- Do NOT ask the user to prioritize without a concrete tradeoff
- Do NOT let the architecture stay on a lower mode when analysis reveals higher risk
- Do NOT proceed without user approval — use `ask_user` for sign-off
- Do NOT stop to narrate after approval — continue automatically to planning

## Next
When architecture and validation are complete and approved via `ask_user`,
immediately load the `mission-pm` skill and continue automatically—do not
pause to narrate the transition.
