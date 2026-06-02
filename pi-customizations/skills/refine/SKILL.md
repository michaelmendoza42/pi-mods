---
name: refine
description: Use when a behavior, feature, workflow, UX rule, or shared term must not quietly regress. Hardens the change by updating canonical docs, improving discoverability and glossary coverage, removing contradictory stale docs/code/comments, and adding or updating Playwright regression coverage.
---

# Refine

Use this skill after a meaningful behavior or feature change when the next risk is future erosion, accidental rollback, or agents/humans reintroducing the old behavior.

Typical triggers:
- “make sure this doesn’t get reverted”
- “lock this in”
- “future agents keep undoing this”
- “the docs/tests still point at the old thing”
- “make the right behavior easier to find and harder to regress”

## Goals

- Encode the intended behavior in the canonical docs future humans and agents will actually read.
- Improve discoverability so the right term, path, workflow, or feature is easy to find later.
- Remove or rewrite stale material that still advertises the old behavior.
- Add or update Playwright coverage so a user-visible regression fails loudly.
- Leave a crisp proof trail showing where the contract now lives.

## Guardrails

- Prefer updating existing source-of-truth docs over creating parallel docs.
- If no clear canonical doc exists, ask before inventing a new long-form doc; a glossary or nearby README may be enough.
- Do not leave contradictory old/new guidance side by side. Delete, rewrite, or retire the stale path.
- Prefer extending an existing Playwright suite/spec over introducing a second testing pattern.
- Make Playwright assertions about user-visible behavior, not implementation trivia.
- If the product is not browser-based, say why Playwright is not the right fit and use the closest existing regression harness instead — but default to Playwright whenever real browser behavior is part of the contract.
- Do not sprawl into unrelated cleanup.

## What counts as discoverability

Good targets include:
- canonical README or feature doc
- command help, prompt text, inline usage text, or empty-state guidance
- glossary / technical glossary entries and aliases
- nearby architecture or workflow docs
- test names and comments that surface the intended contract
- UI copy or affordances that teach the right user path

## Default workflow

### 1. Define the contract to protect

State clearly:
- the exact behavior, feature, workflow, or term that must not regress
- the old behavior/term that must be retired
- what a future maintainer or agent is most likely to accidentally undo

### 2. Find the canonical surfaces

Inspect the minimum set of places future people will really see:
- README / docs / AGENTS / prompts
- glossary or technical glossary
- inline help text or nearby comments
- existing Playwright specs and test naming

Prefer a few high-signal surfaces over broad doc churn.

### 3. Update docs and discoverability

- Put the intended contract into the canonical doc.
- Add glossary entries or aliases when naming matters.
- Improve nearby discoverability so the correct path is easy to spot without deep spelunking.
- Prefer edits that future humans and future agents will encounter naturally.

### 4. Remove contradictions

Remove or update stale material that points the wrong way, including:
- old docs or README text
- obsolete comments
- stale test names/descriptions
- dead branches, flags, or fallback code that silently preserves the retired behavior
- duplicate docs that disagree about the contract

### 5. Add or update Playwright protection

- Add or extend a spec that reproduces the user-visible contract.
- Assert the outcome that would fail if the old behavior returned.
- Prefer stable selectors, readable test names, and the smallest realistic end-to-end flow.
- If useful, pair this with `/skill:visual-test` for extra browser evidence.

### 6. Validate

Run the smallest relevant proof bundle that gives confidence:
- the targeted Playwright spec(s)
- any nearby targeted tests
- any doc or lint checks directly affected by the change

If verification is blocked, say exactly what is still unverified and why.

### 7. Handoff

Report:
- what contract is now protected
- which canonical docs / discoverability surfaces were updated
- what stale or contradictory material was removed
- which Playwright checks now guard the behavior

## Playwright guidance

Prefer tests that:
- name the protected behavior directly
- would fail for the old behavior
- check visible copy, navigation, enabled/disabled state, persistence, or another user-facing outcome
- stay narrow and repeatable

Avoid tests that:
- assert only internal helpers or CSS classes unless those are the actual contract
- duplicate lower-level coverage without protecting the user-visible outcome
- depend on brittle timing or incidental DOM structure when a stronger assertion exists

## Output expectations

When using this skill:
1. State the behavior/feature/term being protected.
2. List the canonical docs / discoverability surfaces updated.
3. List outdated or contradictory docs/code/comments/tests removed or corrected.
4. Report the Playwright spec(s) added or updated and whether they passed.
5. State any remaining risk or blocker.

## Notes

Arguments passed after `/skill:refine` should be treated as the contract to protect, old terminology to retire, scope hints, or specific regression risks.
