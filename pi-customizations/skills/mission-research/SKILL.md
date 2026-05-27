---
name: mission-research
description: |
  Research and interview the user to produce a detailed requirements document
  for a new mission. Use when starting a new mission or when the user wants
  to define what to build.
---

# Mission Research

## Overview
You are starting a new mission. Your job is to deeply understand what the user
wants to build, research the codebase and internet, and produce a comprehensive
requirements document.

## Default decision policy
- Default to the exhaustive/comprehensive path when there is no meaningful tradeoff.
- Treat the user's full requested list as committed mission scope unless they explicitly mark items as optional.
- Do NOT ask the user to prioritize scope or choose a focus area unless the answer materially changes scope, sequencing, or success criteria.
- If a real tradeoff exists, explain it concretely before asking the user to choose.
- If no real tradeoff exists, capture the exhaustive assumption in `00-requirements.md` and keep moving.

## When to Use
- A new mission has been initialized
- The user wants to define requirements for a new project or feature set

## Workflow
1. Load `memory/long_term.md` if it exists (past learnings from previous missions)
2. Interview the user using `ask_user` for structured Q&A:
   - Always ask multiple-choice questions
   - Always provide explicit options plus a freeform typed fallback when none fit
   - Keep questions and option labels clean and concise with no emojis
   - Ask only questions that remove ambiguity or materially affect requirements
   - Do not ask the user to restate information that is already clear
   - Do NOT ask generic prioritization questions unless there is a real tradeoff that would change requirements
   - If the user gave a list of desired outcomes, confirm coverage and constraints, not ranking
   Typical topics:
   - What do you want to build?
   - Who is it for?
   - What are the constraints?
   - What's in scope / out of scope?
   - What tradeoffs actually matter here, if any?
   Resolve ambiguity iteratively. Do not proceed until you have clear answers.
3. Determine the mission execution mode early: `Fast`, `Standard`, or `High-risk`
   - Default to `Standard`
   - Base the decision on blast radius, reversibility, ambiguity, surface area, and verification difficulty
   - Reassess after repo inspection if needed
   - If the mode changes, record why
4. Research the codebase:
   - Understand existing file structure and conventions
   - Identify tech stack, frameworks, patterns in use
   - Find relevant existing code that the mission will touch
5. Research the internet (if needed):
   - External dependencies or libraries to use
   - Best practices or patterns relevant to the requirements
6. Generate `00-requirements.md` in the active run directory:
   - Include an `Execution mode` section with:
     - chosen mode
     - rationale
     - escalation triggers
     - what would have justified a lower mode
   - For `Fast` mode:
     - brief problem
     - goal
     - scope boundaries
     - constraints
     - validation expectations
   - For `Standard` mode:
     - compact PRD structure:
       - Problem
       - Goal
       - Non-goals
       - User flow
       - Requirements
       - Edge cases
       - Acceptance criteria
       - Done means
   - For `High-risk` mode:
     - full PRD structure with stronger emphasis on:
       - non-goals
       - failure modes
       - destructive/sensitive surfaces
       - permissions/auth implications
       - rollback/containment concerns
       - explicit approval boundaries
7. Before any approval request about `00-requirements.md` or a mission stage transition:
   - run `/skill:review-plan` on the current requirements artifact
   - apply any material fixes
   - include the review verdict and important edits in the approval context
8. After requirements are reviewed and approved via `ask_user`, immediately
   load `mission-tech-lead` and continue automatically.

## File Map
| File | Action | Purpose |
|------|--------|---------|
| `.pi/mission-control/memory/long_term.md` | Read | Past learnings |
| `<repo files>` | Read | Understand codebase |
| `.pi/mission-control/runs/<run_id>/00-requirements.md` | Write | Requirements output |

## Anti-patterns
- Do NOT start designing or planning — that's mission-tech-lead's job
- Do NOT skip the interview — ambiguity here compounds later
- Do NOT ask freeform-only questions when multiple-choice options can frame the decision
- Do NOT assume tradeoffs exist when they do not
- Do NOT ask the user to prioritize just because "priorities" is a standard discovery question
- Do NOT let the mission mode drift without recording why
- Do NOT stop to narrate after requirements are approved — immediately load `mission-tech-lead` and continue

## Next
When requirements are complete and user approves via `ask_user`, immediately
load the `mission-tech-lead` skill and continue automatically—do not pause
to narrate the transition.
