---
name: cleanup-help
description: "Reviews the current working tree for staged, unstaged, and untracked files, then recommends what to do with each change: commit, split into a later commit, archive, ignore, restore, or delete. Use when a repo feels messy and you want a cleanup plan before acting."
---

# Cleanup Help

Use this skill when the user wants a practical cleanup pass over a repository's
current working tree without blindly changing anything.

## Goals

- Inspect all uncommitted work: staged, unstaged, and untracked.
- Explain what each file appears to be and whether it looks intentional.
- Recommend the next action for each item: commit now, keep for later,
  archive, ignore, restore, or delete.
- Separate likely real work from scratch files, generated output, logs, and
  accidental edits.
- Avoid destructive actions unless the user explicitly approves them.

## Guardrails

- Do not delete, restore, archive, or commit files automatically unless the
  user explicitly asks you to do so.
- Be careful with untracked files: they may contain valuable work.
- If a file's purpose is ambiguous, say so and recommend asking before acting.
- Prefer evidence from file contents, git history, and paths over guesswork.
- If the repo is not cleanly understandable from `git status` alone, inspect
  the relevant files before recommending action.
- If not inside a git repo, say that clearly and ask whether the user wants a
  plain filesystem cleanup review instead.

## Workflow

### 1. Inventory the working tree

Start with git evidence:

```bash
git rev-parse --show-toplevel
git status --short --branch --untracked-files=all
git diff --stat
git diff --cached --stat
```

If useful, also inspect:

```bash
git ls-files --others --exclude-standard
git diff --name-only
git diff --cached --name-only
```

### 2. Read the relevant files

For each changed or untracked file that needs interpretation:

- read the file or the relevant excerpt
- infer whether it is source, docs, generated output, debug output, scratch
  notes, exported assets, or temporary data
- when helpful, inspect nearby git history or surrounding files to understand
  intent

### 3. Classify each item

Use one recommendation per file when possible:

- **commit now** — clearly part of the current task and worth keeping
- **commit separately** — legitimate work, but should land in its own commit
- **keep uncommitted for now** — intentional WIP that should stay local briefly
- **archive** — worth preserving, but not in the main tracked location
- **ignore** — local machine or generated artifact that should probably live in
  `.gitignore` or equivalent
- **restore/delete** — accidental, obsolete, or disposable
- **ask first** — ambiguous, risky, or potentially valuable but unclear

Also call out when multiple files obviously belong together as one commit.

### 4. Explain the reasoning

For each recommendation, give a short reason grounded in evidence:

- file path and status
- what the file appears to be
- why the suggested action fits
- whether there is risk of losing meaningful work

### 5. Propose a cleanup plan

End with a concrete next-step plan such as:

1. commit these files together
2. move/archive these files
3. add these patterns to ignore rules
4. confirm before deleting/restoring these items

If the user asked only for advice, stop there.
If they then choose actions, carry them out carefully in a follow-up step.

## Output format

Prefer this structure:

### Working tree summary
- branch
- staged count
- unstaged count
- untracked count

### Recommended actions
- `path` — **action** — short reason

### Suggested commit slices
- slice name: file list

### Needs confirmation
- files that should not be changed without user approval

### Optional repo hygiene
- possible `.gitignore` additions
- likely generated or scratch artifacts

## Notes

Arguments passed after `/skill:cleanup-help` should be treated as scope hints,
repo/path hints, or cleanup constraints such as "don't delete anything" or
"focus on untracked files only".
