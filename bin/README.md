# pi-sync

Smart sync between this repo and the live pi install at `~/.pi/agent/`.

## Tracking model

A path is **tracked** iff it exists under `pi-customizations/`.
New live items show up in `status` as untracked — opt in with `pi-sync add`.

## Mapping

| Repo                                      | Live                                  |
| ----------------------------------------- | ------------------------------------- |
| `pi-customizations/skills/<name>/`        | `~/.pi/agent/skills/<name>/`          |
| `pi-customizations/extensions/<file>`     | `~/.pi/agent/extensions/<file>`       |
| `pi-customizations/prompts/<file>`        | `~/.pi/agent/prompts/<file>`          |
| `pi-customizations/themes/<file>`         | `~/.pi/agent/themes/<file>`           |
| `pi-customizations/config/<file>`         | `~/.pi/agent/<file>` (flat allowlist) |

Tracked config files are listed in the `CONFIG_FILES` array near the top of
`bin/pi-sync`.

## What `pi-sync` does not manage

`pi-sync` does **not** decide which pi package is active.

It does not sync or resolve:

- `~/.pi/agent/settings.json` `packages[]`
- local package source trees under `pi-customizations/packages/`
- upstream / npm-installed copies that also exist under `node_modules`

So if a command comes from a package (for example `/plan`), inspect
`~/.pi/agent/settings.json` first. That file tells you whether pi is loading:

- a local repo path such as `/Users/michael/Projects/Code/pi-mods/pi-customizations/packages/pi-plan`
- an npm source like `npm:@ifi/pi-plan`
- or both, in which case the configured package list is the thing to audit before patching code

## Main commands

```bash
pi-sync status              # show drift, inferred sync direction, + untracked live items
pi-sync sync                # smart two-way sync for all tracked items
pi-sync sync skills/foo     # sync just one tracked item
pi-sync resolve skills/foo --repo   # force repo → live for one tracked item
pi-sync resolve skills/foo --live   # force live → repo for one tracked item
pi-sync diff [path]         # inspect exact diffs
pi-sync add <livepath>      # start tracking a live item
pi-sync rm  <logicalpath>   # stop tracking (repo only; live untouched)
```

## How `sync` decides direction

`pi-sync sync` keeps a local baseline in `.pi-sync/state.tsv`.
That file is local machine state and is gitignored.

For each tracked item:

- if only **repo** changed since the last sync → copy repo → live
- if only **live** changed since the last sync → copy live → repo
- if both changed but are now identical → just record the new baseline
- if live is missing but repo is tracked → reinstall live from repo
- if both changed differently → **stop and ask you**
- `status` tells you whether the next sync would go repo → live, live → repo, or prompt
- if this is the first run and repo/live already differed → **stop and ask you**

When `sync` cannot safely infer direction, it prompts with:

If you already know the answer and want to skip the prompt, use:

```bash
pi-sync resolve <logical-path> --repo
pi-sync resolve <logical-path> --live
```


- `repo` — keep repo, overwrite live
- `live` — keep live, overwrite repo
- `diff` — show the exact diff first
- `skip` — leave it alone for now
- `abort` — stop the whole sync

## Typical flow

```bash
pi-sync sync
git diff
git commit
```

## `dev-ports`

`bin/dev-ports` keeps a machine-local registry of stable unique ports for local webapp repos.

Typical workflow:

```bash
# Discover repos and assign ports starting at 5173
bin/dev-ports scan /Users/michael/Projects/Code

# Show assigned ports + whether anything is currently listening there
bin/dev-ports list

# Get or create the assigned port for one repo
PORT="$(bin/dev-ports ensure /path/to/repo)"
```

Registry details:
- default registry path: `~/.pi/agent/dev-ports.json`
- default starting port: `5173`
- assignments are stable per repo even when the app is not running
- `ensure` normalizes to the git repo root when possible, so subdirectories map to the same repo entry

## Notes

- Live-only items are never auto-added; they stay untracked until you explicitly
  `pi-sync add` them.
- `pull` and `push` still exist as legacy/manual escape hatches, but the normal
  workflow should be `sync`.
