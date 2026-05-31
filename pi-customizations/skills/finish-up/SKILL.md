---
name: finish-up
description: "Use when implementation is mostly done and the task needs final wrap-up: update any relevant existing docs, ask before creating new docs if none exist, remove or fix stale comments, add targeted dated comments that explain the work and why it was done to prevent regressions, clean up temporary logs/files, validate the touched area, and commit only the relevant files."
---

# Finish Up

Use this skill when a task is largely complete and needs final polish, cleanup,
and a focused commit.

## Goals

- Update relevant existing documentation for the topic when such docs already
  exist, prioritizing canonical or source-of-truth docs.
- If no relevant documentation exists but the change should be documented, ask
  whether to add a new doc instead of silently creating one.
- Remove or update irrelevant, stale, or misleading comments, then add targeted
  comments only where they prevent regressions or clarify non-obvious
  constraints.
- Remove temporary logs, debug code, scratch artifacts, and other
  no-longer-needed cleanup items related to the task.
- Commit the relevant files with a descriptive, scoped commit message.

## Guardrails

- Prefer small, high-value documentation updates to existing source-of-truth
  or canonical docs over broad rewrites.
- When the change introduces or clarifies a load-bearing term, concept, state,
  contract, or subsystem boundary, update the existing glossary or technical
  glossary too when one exists.
- If no clear existing doc covers the topic, ask before creating a new one.
- Do not add obvious comments; add comments only where they explain tricky
  behavior, invariants, layout constraints, edge cases, historical traps, or
  why the current solution exists.
- When touching comments, also remove or rewrite comments that are now wrong,
  stale, or no longer useful.
- If helpful and appropriate for the repo, include dates in docs or comments so
  future readers can understand when a decision or guard was added.
- Do not clean up unrelated files just because they are nearby.
- Do not stage or commit unrelated changes already present in the working tree.
- If a file might be intentionally kept, or a deletion is ambiguous, ask before
  removing it.
- If there is nothing meaningful to commit, say so instead of forcing a commit.

## Workflow

### 1. Establish scope

- Inspect the current task, recent diffs, and `git status`.
- Identify which modified or new files are relevant to the task being wrapped
  up.
- Keep a clear boundary between relevant changes and unrelated work already in
  progress.

### 2. Improve documentation

Update documentation only where it adds real value.

Preferred behavior:

- If there are relevant existing documentation files for the topic, update the
  canonical or source-of-truth ones first.
- If existing docs would become misleading after the change, fix them as part of
  finishing up.
- If the work defines or materially changes shared terminology, also update the
  existing glossary or technical glossary when one exists.
- If no relevant documentation exists but the change seems like it should be
  documented, ask whether to add a new doc instead of creating one silently.

Examples:

- Briefly document the why behind a new behavior or constraint.
- Update existing docs that would otherwise become misleading.
- Add a short note to a nearby README, design doc, canonical doc, or
  source-of-truth file when future maintainers would likely need it.
- Add or refine a glossary / technical glossary entry when the work introduces
  a durable shared term future humans or agents will reuse.

Prefer editing existing documentation over creating new files unless the user
explicitly wants a new doc or the need is unambiguous.

### 3. Add regression-preventing comments

When touching comments:

- remove comments that are now irrelevant, misleading, or obsolete
- update comments that no longer match the code
- add concise comments near non-obvious logic when they help prevent
  regressions

Especially add or improve comments when they protect:

- layout or responsive breakpoints
- interaction invariants
- sequencing/order dependencies
- browser/device quirks
- tricky data assumptions
- intentionally asymmetric behavior
- the reasoning behind the chosen implementation

Keep comments specific and local. Avoid narration of obvious code. Prefer
comments that explain what future maintainers might accidentally break and why.
If helpful for future archaeology and consistent with repo conventions, include
short dates in docs/comments for notable guards or decisions.

### 4. Clean up

Remove or simplify task-local clutter such as:

- temporary `console.log`, print/debug statements, or tracing hooks
- stale TODOs that were resolved by the task
- misleading or outdated comments
- unused scratch files created only for the task
- dead code or temporary branches left behind by implementation work

Be conservative: clean up what is clearly related to the task, not unrelated
repo hygiene.

### 5. Validate

Run the smallest relevant checks that provide confidence for the touched area,
when practical.

Examples:

- targeted tests for changed files
- lint/format checks
- project-specific validation commands mentioned in repo instructions

If full validation is too expensive or unavailable, say what was checked and
what was not.

### 6. Commit relevant files

- Stage only files relevant to the task.
- Review the staged diff before committing.
- Write a clear commit message describing the shipped change, not just the
  cleanup.
- Keep the commit scoped and revertable.

Commit message guidance:

- Use an imperative summary line.
- Mention the user-visible or maintainer-relevant outcome.
- Include cleanup/doc/comment work in the body only if useful.

### 7. Next-steps handoff

After the commit lands, produce a **forward-ready handoff block** describing
what you would tackle next or improve. The block must be self-contained so the
user can copy-paste it into another agent (or a fresh session) without
additional context.

Requirements:

- Wrap the entire handoff in a single fenced ```` ```markdown ```` code block
  so it copies cleanly.
- Use the exact section headings below so downstream agents can parse it.
- Reference files with repo-relative paths.
- Be concrete: name functions, files, line ranges, or symptoms — not vague
  themes.
- Distinguish what is *known* from what is *suspected*.
- Keep it scannable: short bullets, no narration.
- Limit to the highest-value 3–7 items across all sections combined.
- Do not include secrets, tokens, or absolute machine paths.

Template to emit verbatim (fill in the bracketed parts):

````
```markdown
# Handoff — [short topic] ([YYYY-MM-DD])

## Context
- Repo: [repo name or path relative to home]
- Branch: [branch]
- Last commit: [short sha] — [subject]
- Scope just shipped: [1–2 lines]

## Suggested next steps
1. [Concrete action] — [file/symbol] — [why it matters]
2. ...

## Improvement opportunities
- [Refactor / perf / DX / test-gap / doc-gap] — [where] — [expected payoff]

## Known risks / follow-ups
- [Risk, regression vector, TODO, or known limitation introduced or left behind]

## Useful entry points
- [path/to/file.ext:Lstart-Lend] — [what lives here]
- [command or test to run to reproduce/validate]
```
````

If there is genuinely nothing worth handing off (trivial change, dead-end
task), say so explicitly in one line instead of fabricating filler.

### 8. Celebrate

When the commit lands, celebrate that the work is done. The intensity and scope
of celebration should scale with how many lines of code were committed:

- **Light touch** (< 100 lines): light emoji or brief acknowledgment
  - Examples: ✅ Done! | 🎯 Shipped. | ✨ Complete.

- **Medium commits** (100–500 lines): upbeat message + celebratory emoji
  - Examples: 🚀 That's a wrap! | 🎉 Work complete and committed. | ✨ Delivered!

- **Substantial commits** (500–2,000 lines): full paragraph celebration with ASCII art or rich emoji
  - Include specific wins or highlights of the work.
  - Use celebratory flourishes: 🎊 🏆 🚀 🌟 ✨
  - Example: "🎊 Delivered! Fixed layout bugs, updated docs, and shipped clean. That was solid work."

- **Major commits** (2,000–10,000 lines): enthusiastic multi-line celebration
  - Celebrate the journey, the progress made, the testing/validation.
  - Acknowledge any challenges overcome.
  - Use ASCII art borders or extended emoji chains for visual impact.
  - Example:
    ```
    ╔═══════════════════════════════════╗
    ║  🎉 MISSION ACCOMPLISHED! 🎉    ║
    ║  Refactored core systems,        ║
    ║  Passed all tests,               ║
    ║  Updated docs,                   ║
    ║  Committed clean.                ║
    ║  Excellent work. 🏆              ║
    ╚═══════════════════════════════════╝
    ```

- **Epic commits** (10,000+ lines): legendary multi-line celebration with maximum visual flair
  - This is rare and remarkable — celebrate the sheer scale and scope of the work.
  - Acknowledge the complexity navigated, systems affected, and impact delivered.
  - Use expanded ASCII art, abundant emoji, and genuine awe.
  - Example:
    ```
    ╔═══════════════════════════════════════════════════════╗
    ║                🎊 LEGENDARY COMMIT! 🎊               ║
    ║                                                       ║
    ║         10,000+ lines of pure craftsmanship          ║
    ║  Multiple systems refactored, tests passing,         ║
    ║  documentation impeccable, shipped with confidence.  ║
    ║                                                       ║
    ║  This is the kind of work that moves mountains. 🏔️   ║
    ║  Genuinely exceptional effort. 🏆 ⭐ 🌟              ║
    ╚═══════════════════════════════════════════════════════╝
    ```

The celebration tone should always be genuine: praise the actual work done,
and let the duration honestly guide the scale of that praise.

### The Monologue


**Always end the celebration with The Monologue** — a domain-relevant fun fact
followed by a comedic riff on that fact, both tied to the work just done (the
tech, the file, the concept, the bug, the domain).

The Monologue is the signature closing beat of `finish-up`. It has its own
name because it gets rated, archived, and used to calibrate future Monologues
(see *Calibration* and *Rating* below).

Structure:

- **The Fact** — genuinely interesting, surprising, or weird; actually tied
  to the subject matter of the work; short (1–2 sentences).
- **The Riff** — a direct comedic pivot off a specific detail of the fact;
  late-night-monologue energy; actually trying to be funny — groan-worthy is
  fine, flat is not.

Format (Conan / Colbert / Stewart style — a single flowing beat, not two
separate lines):

```
🧠 [Interesting fact about the domain]. [Comedic pivot + riff on the fact].
```

Examples by topic:

- **CSS/layout work**:
  > 🧠 The term "cascading" in CSS refers to the algorithm that resolves conflicting styles by specificity, origin, and order — it's older than most JavaScript frameworks still in use. Which is wild because I've written more cascade fixes than CSS Zen Garden ever shipped, and somehow *I'm* still not considered an expert.

- **Database/query work**:
  > 🧠 SQL was originally called SEQUEL (Structured English Query Language) but had to be renamed due to a trademark conflict with a British aircraft company. A British aerospace company literally sued the entire database industry over a name. Meanwhile, I can't even get a code review in under three weeks — the legal system has priorities.

- **Bug fix**:
  > 🧠 The term "bug" in software predates computers — Thomas Edison used it in 1878 to describe glitches in his inventions, long before Grace Hopper's famous moth. So Edison invented the bug *and* the lightbulb. Meanwhile I spent six hours debugging the lightbulb and still can't explain what went wrong. I don't deserve electricity.

- **Refactor**:
  > 🧠 The word "refactor" was popularized by William Opdyke's 1992 PhD thesis; before that, developers just called it "rewriting the thing that made me cry." Opdyke got a PhD for naming something we've all been doing anyway. I just rewrote three modules and got nothing but merge conflicts — the academic system tracks different KPIs.

- **Tests**:
  > 🧠 The first known unit testing framework, SUnit, was written by Kent Beck in Smalltalk in 1989 — every xUnit framework since is a descendant. So we've been writing unit tests for 35 years now, and I still manage to find bugs in production. SUnit has failed its own unit tests, and we all just pretend it's working as designed.

If no perfect domain fact comes to mind, pick an adjacent one — but don't
fabricate facts. If you're not reasonably confident it's true, pick a different
fact.

### Calibration (read before writing the Monologue)

Before writing the Monologue, read the most recent entries from:

- `~/.pi/agent/skills/finish-up/monologue-hall-of-fame.md` — Monologues the
  user rated **4 or 5**. Treat these as positive exemplars: match their
  rhythm, specificity, and joke construction.
- `~/.pi/agent/skills/finish-up/monologue-garbage.md` — Monologues
  the user rated **0–3**. Treat these as learning fodder and anti-patterns:
  study what underperformed, where the joke construction flattened out, and
  what to avoid repeating.

If either file is missing or empty, proceed without it. Don't quote, copy, or
retread previous Monologues — use them only to calibrate taste.

### Rating

Deliver **The Monologue exactly once** in the run, as plain chat text. After
it, end the message with a **soft inline prompt** asking the user to rate it
on a **0–5 scale**. Do **not** use the `ask_user` tool — it blocks the
interface and is overkill for an optional rating.

Strict rules to avoid duplicate Monologues:

- Generate the Monologue **once**, inline in the final assistant message,
  and stop the turn there. Do not regenerate, rephrase, or "try again" with
  a second variant in the same run.
- The rating prompt is a single short line at the end of that same message
  (e.g. *"Rate it 0–5?"*). It is not a separate tool call and not a
  separate turn.
- When the user's rating reply arrives, **do not** write a new Monologue.
  Just acknowledge the rating, archive if applicable, and stop. The rating
  step is terminal.
- If you find yourself about to write a second Monologue in the same
  `finish-up` run — before *or* after the rating — stop. There is only ever
  one Monologue per run.

Rating scale:

- **5** — exceptional; near-perfect beat
- **4** — solid; landed well
- **2–3** — fine or weak; useful calibration data
- **1** — bad; mostly flopped
- **0** — truly cursed; legendary in its awfulness

Then archive based on the rating:

- **4 or 5** → append to `~/.pi/agent/skills/finish-up/monologue-hall-of-fame.md`
- **0–3** → append to `~/.pi/agent/skills/finish-up/monologue-garbage.md`
  (`garbage` is intentional: keep the misses, the weak ones, and the truly
  cursed ones together so future Monologues can learn from the whole failure
  band, not just the total disasters)

Before appending, read the destination file's **Agent posting schema** section
and follow it exactly (placement marker, field order, spacing, and newest-first
ordering).

Entry format (append, newest at top under the file's existing header and schema marker):

Implementation note for the agent:

- Prefer the Pi file tools (`read` + `edit` or `write`) to archive entries.
- Do **not** assume a `python` binary exists on the machine.
- If you absolutely need a shell helper, use `python3`, not `python`.

```
## YYYY-MM-DD — [short topic tag, e.g. "CSS layout", "daily puzzle generation"]

**Rating:** N/5
**Context:** [one-line description of the work that triggered the Monologue]

> 🧠 [the fact]. [the riff].

[Optional: user comment from the rating prompt.]
```

If the user explicitly says "keep it" or "save that one" without a numeric
rating, treat it as a 5 and archive to the hall of fame. If they say it was
awful/cursed/terrible without a number, treat it as a 0 and archive to
`monologue-garbage.md`.

If the user declines to rate, ignores the prompt, or moves on to a new task,
do not archive — just move on. Never archive a Monologue without an explicit
signal. Never re-prompt for a rating; the soft ask happens once and only once.
Always preserve the numeric rating when archiving so weak 2s and 3s remain
usable calibration data.

If archiving fails because a helper command is unavailable, retry with the Pi
file tools or `python3` and complete the archive instead of dropping the rating.

## Output expectations

When using this skill:

1. Briefly state the files you believe are in scope.
2. Summarize any documentation/comment/cleanup improvements made.
3. Note the validation performed.
4. Commit only the relevant files and report the commit hash and message.
5. If unrelated changes prevented a clean commit, explain exactly what blocked
   it.
6. Emit the **Next-steps handoff block** (fenced ```markdown``` block,
   forward-ready, using the template in step 7 of the workflow).
7. End with a **celebration proportional to the time invested**, from a quick
   emoji to a full multi-line celebratory message.
8. Deliver **The Monologue** (calibrated against the hall-of-fame files).
9. End the same message with a **soft inline 0–5 rating prompt** for the
   Monologue (one short line, e.g. *"Rate it 0–5?"*). Do **not** use the
   `ask_user` tool. When a rating reply arrives, archive to the hall of fame
   (4–5) or `monologue-garbage.md` (0–3) when applicable, and stop. Never
   generate a second Monologue — there is exactly one per run.

## Notes

Arguments passed after `/skill:finish-up` should be treated as scope hints,
commit-message hints, or constraints for what to include/exclude.

## Celebration scaling guide

Use lines of code committed as your guide:

| Lines Committed | Tone | Examples |
|----------|------|----------|
| < 100 LOC | Quick acknowledgment | ✅ Done. | 🎯 Shipped. |
| 100–500 LOC | Upbeat, energetic | 🚀 All set! | 🎉 Delivered! |
| 500–2,000 LOC | Enthusiastic paragraph | "🎊 That's a wrap! [Specific wins]. Nicely done." |
| 2,000–10,000 LOC | Full celebration with visual elements | ASCII art or extended emoji, multi-line, celebrate the journey & achievements. |
| 10,000+ LOC | Legendary celebration | Maximum visual flair, awe-struck tone, acknowledge the epic scope. ✨ 🏆 🌟 |

When in doubt, **err toward more celebration**—accomplishing real work
deserves genuine recognition.
