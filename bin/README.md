# pi-sync

Two-way sync between this repo and the live pi install at `~/.pi/agent/`.

## Tracking model

A path is **tracked** iff it exists under `pi-customizations/`. New live items
show up in `status` as untracked — opt in with `pi-sync add`.

## Mapping

| Repo                                      | Live                                  |
| ----------------------------------------- | ------------------------------------- |
| `pi-customizations/skills/<name>/`        | `~/.pi/agent/skills/<name>/`          |
| `pi-customizations/extensions/<file>`     | `~/.pi/agent/extensions/<file>`       |
| `pi-customizations/prompts/<file>`        | `~/.pi/agent/prompts/<file>`          |
| `pi-customizations/themes/<file>`         | `~/.pi/agent/themes/<file>`           |
| `pi-customizations/config/<file>`         | `~/.pi/agent/<file>` (flat allowlist) |

Tracked config files are listed in the `CONFIG_FILES` array near the top of
`bin/pi-sync`. Edit that list to track additional flat files in
`~/.pi/agent/`.

## Commands

```
pi-sync status              # show drift
pi-sync diff [path]         # unified diff for tracked items (or one)
pi-sync pull [path]         # live → repo (all tracked, or one)
pi-sync push [path]         # repo → live (all tracked, or one)
pi-sync add <livepath>      # start tracking a live item (live → repo)
pi-sync rm  <logicalpath>   # stop tracking (deletes from repo only)
```

`<path>` / `<logicalpath>` is the logical form shown by `status`, e.g.
`skills/finish-up`, `config/AGENTS.md`, `extensions/superset-hooks.ts`.

`<livepath>` for `add` is an absolute or `~/.pi/agent/...` path.

## Typical flows

**Capture changes you made live:**

```
pi-sync status              # see what differs
pi-sync diff                # review
pi-sync pull                # bring everything into repo
git diff && git commit
```

**Reinstall on a fresh machine / push curated repo state to live:**

```
pi-sync push
```

**Adopt a new live skill into the repo:**

```
pi-sync add ~/.pi/agent/skills/my-new-skill
```
