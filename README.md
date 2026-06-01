# pi-mods

Source-of-truth repo for Michael’s Pi harness customizations and local Pi packages.

## What this repo is for

`pi-mods` tracks the files that should stay in sync with the live Pi agent directory at `~/.pi/agent`.

Primary workflow:
1. Edit tracked files in this repo (not directly in `~/.pi/agent`).
2. Inspect drift with `bin/pi-sync status`.
3. Reconcile with `bin/pi-sync sync` (or targeted `sync <logical-path>`).

## Repo audit summary

- **Main sync system:** `bin/pi-sync` (two-way, baseline-aware sync)
- **Tracked customizations root:** `pi-customizations/`
  - `config/` (flat files synced to `~/.pi/agent/`)
  - `skills/`, `extensions/`, `prompts/`, `themes/`
- **Local packages:** `pi-customizations/packages/`
  - `pi-plan` (`@ifi/pi-plan-fork`, includes `npm test` via Vitest)
  - `pi-mission` (`@ifi/pi-mission-gate`)
- **Sync baseline state:** `.pi-sync/state.tsv`
- **Extra theme work:** `themes/` (includes Superset theme variants)

## Important commands

```bash
# Show drift + untracked live items
bin/pi-sync status

# Smart two-way sync (all tracked items)
bin/pi-sync sync

# Sync one tracked item
bin/pi-sync sync skills/<name>

# Inspect exact diff
bin/pi-sync diff [logical-path]

# Start/stop tracking
bin/pi-sync add <live-path>
bin/pi-sync rm <logical-path>

# Force conflict resolution direction
bin/pi-sync resolve <logical-path> --repo
bin/pi-sync resolve <logical-path> --live

# Assign stable per-repo webapp dev ports
bin/dev-ports scan /Users/michael/Projects/Code
bin/dev-ports list
bin/dev-ports ensure /path/to/repo
```

## Key behavior / caveats

- `sync` is baseline-aware:
  - repo-only change since last baseline → repo wins automatically
  - live-only change → live wins automatically
  - both changed differently → prompts for resolution
- Live-only files are **not auto-tracked**; add explicitly with `pi-sync add`.
- `pi-sync` does **not** decide which Pi package is active.
  - Check `~/.pi/agent/settings.json` (`packages[]`) to see what Pi actually loads.

## Suggested contributor workflow

1. Run `bin/pi-sync status` before edits.
2. Make focused changes in `pi-customizations/...`.
3. Re-run `bin/pi-sync diff` and `bin/pi-sync status`.
4. Apply `bin/pi-sync sync` (or targeted sync).
5. If package behavior is involved (`/plan`, mission tools), verify active package source in `~/.pi/agent/settings.json`.

## New local Pi setup

If you want this repo to become your local Pi customization source:

1. Clone the repo somewhere stable.
2. Make sure Pi is installed and `~/.pi/agent/` exists.
3. Run sync from the repo root:

```bash
bin/pi-sync status
bin/pi-sync sync
```

4. If you want this repo’s local packages to be active, check `~/.pi/agent/settings.json` and point `packages[]` at the repo copies under `pi-customizations/packages/`.
5. Re-run `bin/pi-sync status` anytime you want to verify drift.

### Common first-time checks

```bash
# See what is tracked and what differs
bin/pi-sync status

# Sync everything tracked in the repo
bin/pi-sync sync

# Inspect a specific package source before changing it
jq '.packages' ~/.pi/agent/settings.json
```

## Related docs

- Project-specific agent guidance: `AGENTS.md`
- Sync usage notes: `bin/README.md`
- Webapp port registry helper: `bin/dev-ports`
