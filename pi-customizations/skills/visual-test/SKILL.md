---
name: visual-test
description: Use when UI, layout, interaction, or browser behavior needs real verification. Inspects the app with Chrome DevTools MCP and/or Playwright to confirm the rendered interface, user flows, console state, network behavior, and visual regressions actually work.
---

# Visual Test

Use this skill when code changes are not enough to trust correctness and the app
should be checked in a real browser.

## Core rule

Do not stop at static code inspection when browser evidence would reduce
uncertainty.

If a user is asking whether something *works*, *looks right*, *is clickable*,
*is visible*, *is aligned*, *responds correctly*, or *regressed visually*, use
browser tooling and verify it directly.

## Preferred tools

### Chrome DevTools MCP

Use Chrome DevTools MCP for:

- rendered DOM / accessibility snapshots
- clicking, typing, resizing, and interaction checks
- console error inspection
- network request inspection
- screenshots
- Lighthouse / performance spot checks when relevant
- validating responsive behavior at real viewport sizes

### Playwright

Use Playwright when you need:

- repeatable end-to-end flows
- scripted multi-step interactions
- saved screenshots or artifacts
- a second browser automation path if DevTools is awkward
- more deterministic reproduction of a bug

## Default workflow

1. Find or start the target app/page.
2. Open it in Chrome DevTools MCP and inspect the real rendered state.
3. Reproduce the user flow.
4. Check for:
   - visual correctness
   - expected interaction behavior
   - console errors
   - failed or suspicious network activity
   - responsive/layout regressions
5. Take screenshots or snapshots when useful evidence helps.
6. If the flow is long or likely to be repeated, automate it with Playwright.
7. Report what was verified, what failed, and what still remains uncertain.

## What to verify

Depending on the task, explicitly verify some of the following:

- the intended UI is visible
- controls are clickable and enabled when expected
- text is not clipped, overlapped, or off-screen
- layout still works across relevant viewport sizes
- dialogs, menus, and tooltips open and close correctly
- keyboard and focus behavior works when relevant
- network requests succeed and return the expected shape/status
- no new console errors appear during the tested flow
- screenshots match the expected visual result closely enough

## Guardrails

- Prefer evidence over assumption.
- Do not claim something is fixed unless it was exercised in the browser.
- If the app cannot be run locally, say that clearly and explain what could not
  be verified.
- If authentication, seed data, or environment setup blocks testing, surface the
  blocker explicitly.
- When visual output matters, include screenshot-based evidence when practical.

## Suggested reporting format

### Visual test result
- URL / route tested
- viewport(s) tested
- tools used
- flow exercised
- pass / fail summary

### Evidence
- screenshots or snapshot notes
- console findings
- network findings

### Remaining uncertainty
- anything not verified due to environment, auth, data, or time
