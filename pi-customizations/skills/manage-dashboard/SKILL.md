---
name: manage-dashboard
description: Manages the project-admin LAN Services dashboard from any repository, including opt-in, start/stop, refresh, removal, and activity-based ordering. Use when a user asks to add, remove, start, stop, refresh, or prioritize a project on the LAN dashboard.
---

# Manage Dashboard

Operate the LAN Services Homepage from the current repository without relying on a framework-default port or an arbitrary manifest command.

## Locate the control plane

1. Resolve the current repository root with `git rev-parse --show-toplevel`.
2. Resolve `project-admin` at `$HOME/Projects/Code/project-admin`; if missing, locate its checkout before changing anything.
3. Read the current repository's `AGENTS.md`, `config/lan-services.json` when present, and project-admin's `docs/product/lan-services-homepage.md` plus `scripts/portfolio-dev`.
4. Do not modify the global dashboard registry directly. The manifest and `pi-mods/bin/dev-ports` are authoritative.

## Commands

### `add [this repo|<path>]`

- Inspect existing package scripts, service configuration, and deployment/runbook guidance before editing.
- Add or update `config/lan-services.json` with `schemaVersion: 1`, stable `id`, `name`, `enabled: true`, `manageable: true`, and `healthPath`.
- Do **not** store ports or shell commands in the manifest.
- Add a safe, allowlisted launch adapter in `project-admin/scripts/portfolio-dev`; preserve `0.0.0.0` binding and use `pi-mods/bin/dev-ports claim .` at startup.
- Update the repository `AGENTS.md` and the nearest existing runbook/deployment document. Add a targeted test for the new adapter or manifest behavior.
- Start only that card through `scripts/portfolio-dev start <id>`, then verify it through `/api/services` and the browser when available.

### `start|stop <this repo|id>`

- Resolve the manifest ID from the requested repository or supplied ID.
- Reject absent, disabled, or non-manageable manifests. Run only `scripts/portfolio-dev start|stop <id>`; never synthesize a shell command from manifest values.
- Refresh the dashboard API and report its resulting status.

### `refresh`

- Fetch `/api/services` from the local dashboard or use its **Refresh projects** UI control.
- Report validation diagnostics and newly discovered or removed cards. Never allocate ports during refresh.

### `prioritize <this repo|id>`

- Ordering is automatic: enabled cards sort by newest repository-local Pi session artifact, not a manifest priority flag.
- Do not reintroduce `priority` into manifests. If the user wants a card promoted immediately, record the management action in the repository's existing Pi session/state mechanism and refresh; explain that this intentionally changes its activity order.

### `remove|disable <this repo|id>`

- Prefer `enabled: false` to preserve the manifest and its identity. Stop the service first if it is running.
- Remove a launch adapter only when no other active manifest uses it; update tests and docs together.

## Safety gates

- Validate manifest JSON and reject duplicate IDs, malformed paths, and unsupported schema versions.
- Keep launch policy in project-admin's explicit adapters; a repository manifest is metadata only.
- Do not expose or control pi-web, Deluge, ComfyUI, or any service without an explicit approved manifest and safe adapter.
- Do not overwrite an existing manifest, startup script, runbook, or working-tree change without reading it first.
- Treat missing dependencies, credentials, or an unknown launch model as blockers; report the exact next required input instead of guessing.

## Verification

Run the smallest applicable checks:

```bash
cd "$HOME/Projects/Code/project-admin"
python3 -m unittest tests/test_lan_services_home.py
bash tests/portfolio-dev.test.sh
curl --fail --silent http://127.0.0.1:4242/api/services
```

For browser-visible changes, restart `project-admin-lan-services.service` and verify the rendered card with Chrome DevTools or Playwright before claiming review readiness.
