# `@ifi/pi-mission-gate`

> Local mission approval gate for pi.

This package adds a `/mission`-scoped approval hook:

- if a mission workflow asks for approval,
- and the request has not already been reviewed,
- the gate blocks the approval prompt,
- sends a `/skill:review-plan` steer message first,
- and asks the mission agent to re-ask approval with the review verdict and any applied fixes summarized.

## Use case

This is meant for local use while iterating on mission-control style workflows.

## Install locally

Use the package path directly in Pi settings, or load it from the project-local `.pi/extensions/` folder while developing.

## Notes

- The hook is intentionally conservative: it only targets approval-style `ask_user` prompts that look mission-scoped.
- If a request already includes review-plan evidence, it is allowed through.
- The package uses raw TypeScript and does not need a build step.
