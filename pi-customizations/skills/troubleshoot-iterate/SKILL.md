---
name: troubleshoot-iterate
description: Use when the same problem has already been attempted at least once and needs another debugging or repair pass. Create or update one troubleshooting log for the incident, capture what has already been tried and why it failed, choose the next hypothesis, make the next attempt, and record the outcome before stopping.
---

# Troubleshoot Iterate

Use this skill when a problem has already survived at least one attempt.

Typical triggers:
- “we already tried this and it didn’t work”
- “that fix failed catastrophically”
- “try again, but keep track of what we’ve learned”
- follow-up attempts on the same bug, regression, flaky test, or broken change

## Goals

- Keep a durable incident log so repeated attempts build on prior evidence.
- Avoid retrying failed ideas without acknowledging why they failed.
- Make one focused next attempt instead of thrashing across many ideas.
- Update the same log on every iteration unless the user explicitly asks for a separate incident.

## Default log behavior

On every use, first try to **reuse an existing log**.

Priority order:
1. If the user gave an explicit log path, use it.
2. If the user gave an incident slug/title, look for an existing matching log.
3. If a likely existing log is present under `.pi/troubleshooting/`, `troubleshooting/`, or another obvious repo-local incident/debug-notes directory, reuse it.
4. Only if no matching log exists and the incident identifier is clear, create a new one at:
   - `.pi/troubleshooting/<incident-slug>.md`

Rules:
- Prefer **one log per incident**.
- Do **not** create a fresh log on every retry.
- If multiple existing logs look plausible, do not pick one arbitrarily; ask which one to continue.
- If the current attempt has clearly become a different root cause, ask whether to fork a new incident log.
- If you cannot confidently identify an existing log or a good slug from the user’s wording, ask before creating a new one.
- Unless the user asks otherwise, treat troubleshooting logs as working notes, not polished docs.
- Do not commit the troubleshooting log unless the user asks or the repo already tracks this kind of file.

## How to use this skill on later attempts

Yes: on subsequent attempts, run the skill again.

To avoid duplicate logs, pass either:
- the same incident slug, or
- the exact log path

Examples:
- `/skill:troubleshoot-iterate header-overlap`
- `/skill:troubleshoot-iterate .pi/troubleshooting/header-overlap.md`
- `/skill:troubleshoot-iterate api-timeout-regression`

The first thing this skill should do is look for and update the existing log before making new changes.

## Workflow

### 1. Identify the incident

Determine:
- what problem is still unresolved
- what was already attempted
- whether there is an existing log for the same incident

Use user messages, recent diffs, test failures, git history, and nearby notes as evidence when available.

If the user already named the incident, keep that name stable.

### 2. Create or update the troubleshooting log

If no matching log exists, create one using `templates/troubleshooting-log-template.md` as the starting structure.

At minimum, ensure the log contains:
- incident title / slug
- current status
- concise problem statement
- prior attempts and why they failed or were insufficient
- current hypothesis
- next experiment or fix
- results of the current iteration
- next recommended step if unresolved

When backfilling prior attempts, be explicit about:
- what was changed
- what outcome was expected
- what actually happened
- why the attempt failed, was incomplete, or introduced a regression

### 3. Pick the next best hypothesis

Do not jump to many speculative fixes.

Choose the next attempt that is:
- evidence-based
- as small as reasonably possible
- capable of disproving a meaningful hypothesis
- easy to validate

If the correct next step is more investigation rather than code changes, say so and log that as the iteration.

### 4. Make the next attempt

Implement the smallest reasonable change or investigation for the chosen hypothesis.

Stay disciplined:
- do not silently repeat a failed fix unless the underlying conditions have changed
- do not pile on multiple unrelated fixes in one iteration
- call out risky assumptions before acting on them

### 5. Validate

Run the smallest relevant validation that can prove or disprove the hypothesis.

Capture:
- commands run
- tests or scenarios checked
- whether the result improved, failed, regressed, or remained inconclusive

### 6. Update the same log again after the attempt

Always update the log after the attempt, even if the attempt failed.

Record:
- what was tried this iteration
- evidence collected
- result
- why it succeeded, failed, or is still uncertain
- the next most likely step

If the issue is resolved, mark the incident as resolved and summarize the fix.

## Log-writing guidance

- Be concrete and brief.
- Prefer evidence over narrative.
- Distinguish facts, hypotheses, and guesses.
- Preserve failed attempts; they are useful.
- If a prior attempt failed due to a wrong assumption, name the assumption.
- If the latest attempt changes the understanding of the problem, update the summary near the top of the log.

## Output expectations

When using this skill:
1. State which incident log you reused or created.
2. Summarize the known prior attempts.
3. State the next hypothesis before making changes.
4. Report the validation result.
5. Confirm that the troubleshooting log was updated after the iteration.

## Notes

Arguments passed after `/skill:troubleshoot-iterate` should be treated as incident identifiers, log paths, scope hints, or constraints.
