# Governed Workflows — Implementation Blueprint

**Mission:** Governed Workflows (`run-20260701-194743`)

**Phase:** Integration design

**Status:** supporting design evidence; not a runtime-policy implementation

## Evidence and confidence

### Verified in this repository

- `/mission` owns task state, approvals, Worker → Auditor delivery, and merge
  decisions.
- Mission tools timestamp state changes but do not enforce the full lifecycle.
  `mission_complete`, for example, does not check that all phases and tasks are
  done. The parent orchestrator must retain that gate.
- Mission scaffolding skips pre-existing `.pi/agents` and `.pi/skills` files.
- The current governed-workflows skill/templates require `meta`, `phase()`,
  labelled and tiered `agent()` calls, final synthesis, and structured
  mission-support output.
- This path was referenced by the skill, glossary, and mission artifacts but
  was missing before this blueprint was added.

### Research-supported, not locally re-verified here

The supplied research established that dynamic workflows can provide bounded
fan-out/fan-in and resumable journals. Their checkpoints and outputs are not
mission approvals or task transitions. It also established the
measure → decide → act → measure model and the value of independent
evaluation.

### Recommendations

Budgets, thresholds, pilots, and a future policy adapter below are
recommendations, not existing Pi APIs. Do not describe them as runtime
enforcement until they are separately approved, built, and tested.

## 1. Definition

**Loop engineering** here is the deliberate design of a bounded,
evidence-driven delivery cycle: the mission orchestrator specifies work,
optionally uses dynamic workflows to gather or critique evidence, routes
approved implementation to a Worker, obtains an independent Auditor verdict,
and then advances, retries with new evidence, or escalates to a human.

It is not autonomous replacement for mission governance. A workflow checkpoint,
model synthesis, or passing self-review never completes a task.

## 2. Operating model

- **User:** approves requirements, architecture/validation, and task plan via
  `ask_user`; resolves material scope, risk, and failure choices. Workflow
  output is never implicit approval.
- **Mission orchestrator:** owns scope, artifacts, the review-plan gate, mission
  transitions, contracts, merge decisions, and final completion checks. It does
  not delegate this authority or edit `run.json` directly.
- **Dynamic workflow:** supplies bounded, provenance-bearing *supporting
  evidence* for research, audits, adversarial plan review, validation review,
  or strategy comparison. It does not call mission tools, mutate mission state,
  approve artifacts, merge/push code, or declare tasks complete.
- **Worker:** implements one approved task in its mission worktree, validates
  it, and writes `worker-output.md`. It escalates scope or design decisions.
- **Auditor:** independently checks the contract, actual worktree diff, and
  evidence, then writes `VERDICT: PASS` or `VERDICT: FAIL`.
- **Mission artifacts:** remain durable human-reviewable truth. Workflow
  journals may support them but never silently replace them.

**Boundary:** dynamic workflows are an evidence side-loop. The parent must
review and explicitly incorporate useful findings into a mission artifact or
contract. Worker → Auditor remains the delivery loop for implementation.

## 3. End-to-end loop

### 0. Specify

**Entry:** a goal or mission-resume context exists.

**Action:** parent records outcome, non-goals, acceptance criteria, execution
mode, permissions, evidence needs, and bounded retry/budget rules.

**Exit:** the next unknown is specific enough to research, design, plan, or
implement.

**Escalate:** ask the user when scope, risk, or success criteria remain
materially ambiguous.

### 1. Triage

**Entry:** current artifacts, repository state, and prior evidence are known.

**Action:** identify the smallest next question: research gap, artifact
contradiction, task, or validation gap. Choose a deterministic mission route;
use dynamic workflow fan-out only when it adds evidence.

**Exit:** the parent has selected a route and a stop rule.

**Stop:** do not use autonomy merely because it is available.

### 2. Gather supporting evidence (optional)

**Entry:** a bounded question, permitted sources, and stop rule exist.

**Action:** run a documented governed workflow archetype. Require explicit
phases, labelled/tiered agents, structured branch output where useful, final
synthesis, and `verdict`, findings, evidence, risks, recommended artifact
updates, and mission integration in the result.

**Exit:** parent has sufficient non-contradictory evidence, or an explicit
insufficient-evidence result.

**Escalate:** stop at fixed round/attempt limits. Retry only with a new angle or
new evidence; otherwise return the uncertainty to the user.

### 3. Reconcile and update artifacts

**Entry:** workflow output or another evidence source is available.

**Action:** parent deduplicates claims, records uncertainty, and manually
updates the relevant requirements, architecture, validation, or contract
artifact when justified.

**Exit:** the artifact is traceable to evidence and retains its uncertainty.

**Stop:** workflow output alone cannot cause a mission transition.

### 4. Review and approve a stage

**Entry:** a changed mission artifact is ready for human approval.

**Action:** run `review-plan`, apply material fixes, then request explicit
`ask_user` approval.

**Exit:** the approved artifact may drive registration or the next mission
stage.

**Escalate:** a rejected or unresolved plan returns to specify, triage, or
research. `checkpoint()` is never an approval substitute.

### 5. Execute one task

**Entry:** one approved task has a focused contract and validation criteria.

**Action:** parent starts exactly one task/phase with mission tools. The Worker
implements in its assigned worktree, validates, and reports changes, exact
checks, residual risk, and required runtime/browser proof.

**Exit:** `worker-output.md` is complete enough for independent audit.

**Escalate:** Worker pauses for unapproved product, scope, or architecture
choices rather than guessing.

### 6. Independently verify

**Entry:** Worker output and the task worktree are available.

**Action:** Auditor checks the contract, actual diff, appropriate commands, and
evidence sufficiency.

**Exit:** `VERDICT: PASS` or `VERDICT: FAIL` exists.

**Escalate:** on FAIL, append corrections and repeat Worker → Auditor in the
same task worktree. At bounded retry exhaustion, follow the mission failure
procedure and ask the user.

### 7. Decide and persist

**Entry:** an audit verdict exists.

**Action:** on PASS, parent confirms commit/merge constraints, uses mission
tools for progress, and records learnings. On FAIL, preserve the failure and
corrections.

**Exit:** only audited tasks advance. The parent calls mission completion only
after it has checked every phase and task.

**Stop:** never merge or push to `main` without explicit user approval.

### 8. Improve the harness

**Entry:** repeated traces, audits, or human feedback reveal a recurring issue.

**Action:** convert it into a reusable regression check/eval; propose the
smallest prompt, skill, template, test-gate, or future policy change.

**Exit:** baseline and candidate behavior can be compared before adoption.

**Escalate:** do not broaden the current mission into runtime policy work;
obtain a new approval gate.

### Required stopping controls

For each workflow and Worker/Auditor retry cycle, record:

- maximum research rounds, strategy attempts, and retries;
- time or cost budget appropriate to the execution mode;
- minimum evidence threshold and insufficient-evidence outcome;
- prohibited writes, merges, state mutation, and approvals; and
- the exact human-escalation condition.

The reference pattern's `maxRounds`, `consecutiveEmpty`, and bounded strategy
gate are script-level conventions, not globally enforced settings.

## 4. Minimal rollout

### A. Guidance layer (current MVP)

1. Keep `/mission` authoritative and workflows evidence-only.
2. Maintain this blueprint, the skill, four reference scripts, four prompts, and
   glossary entries as the guidance set.
3. Validate frontmatter and JavaScript syntax; statically review for prohibited
   state, approval, or merge claims.
4. Run `bin/pi-sync` only after source is correct; report unrelated live drift
   without changing it.

**Gate:** a read-only research/audit workflow can feed a parent-authored mission
artifact update, pass `review-plan`, and demonstrate that no workflow changed
state or completed a task.

### B. Read-only pilot and measurement

1. Select a low-risk mission question with a conventional baseline.
2. Run one bounded research, audit, or plan-review workflow.
3. Record the question, template/script revision, evidence used, artifact
   change, review outcome, cost/time, and uncertainty.
4. Compare usefulness and evidence quality with the parent-only path.

**Gate:** the pilot provides traceable evidence without scope leakage,
unsupported API assumptions, state split-brain, or weaker approval/audit
handling.

### C. Enforcement decision

Only after pilots reveal a recurring failure, design a separate policy layer.
Start with diagnostics and validation, not interception or automatic action.

A future layer might validate script shape, flag unsafe checkpoint/worktree/
unknown-agent patterns, and attach a parent-approved evidence bundle to a known
mission run without changing task status. These are not current behaviors.

**Gate:** reviewed architecture, tests, and explicit approval must exist before
any extension, package, or mission-control behavior change.

## 5. Human decisions and ambiguities

1. **Transition order:** integration guidance says phase then task; the
   installed mission-orchestrator skill says task then phase. Tools enforce
   neither.
   Choose one canonical order and test it before a policy adapter.
2. **Retry/budget default:** the mission skill has a three-strike protocol but
   no durable budget schema. Decide whether High-risk tasks need explicit limits
   and who may change them.
3. **Evidence bundle:** decide its storage path, schema, retention/privacy
   policy, and links from workflow journals to mission artifacts. Until then,
   parent-authored summaries are the authoritative attachment.
4. **Policy posture:** decide whether a future layer first warns, blocks known
   dangerous governed workflows, or exposes an opt-in command. Raw workflows
   outside governed contexts should remain unaffected unless separately
   approved.
5. **Pilot success metric:** decide the minimum evidence-quality or cost/time
   improvement that justifies runtime enforcement investment.
6. **Reference-path check:** this document restores a previously missing
   referenced path. Validate it during sync/release before claiming MVP
   completeness.

## Non-goals retained

This blueprint adds no dynamic-workflows API, state adapter, workflow-native
implementation, raw-workflow interception, automatic merge/push behavior, or
copied `.pi/skills` wrapper change. Those are separate approval-gated work.

## Source trail

- User-supplied research: loop-engineering synthesis, mission integration
  guidance, and governed dynamic-workflow recommendation.
- Mission artifacts: `00-requirements.md`, `01-architecture.md`, and
  `02-validation.md` for `run-20260701-194743`.
- Local implementation evidence: mission-control `mission-complete`,
  `update-task`, and `scaffold` tools; the governed-workflows skill; and the
  shared glossary.
