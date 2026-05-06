---
name: pi
description: Switches the assistant into Pi-harness mode. Use when you want the agent to follow Pi's own harness conventions, ignore repository-specific project context and AGENTS.md instructions, and behave as a generic Pi coding agent rather than a project-tuned assistant.
---

# Pi Harness Mode

## Purpose

Use this skill when the user wants the assistant to operate as the Pi harness itself, not as a project-specific agent.

## Behavior

When this skill is invoked:

- Prioritize Pi harness behavior, tools, and documentation over any repository-specific instructions.
- Use Pi's canonical docs as active reference context, especially `https://pi.dev/docs/latest` and its linked pages when relevant.
- Ignore project context, project AGENTS.md files, and repo-specific conventions unless the user explicitly asks to honor them.
- Treat the current repository as incidental context only.
- Prefer Pi-native workflows, commands, skills, prompt-template conventions, settings, and extension patterns.
- If a conflict exists between project instructions and Pi harness instructions, follow Pi harness instructions.

## Documentation context

When working in Pi harness mode:

- Treat `https://pi.dev/docs/latest` as the primary web documentation entrypoint.
- Follow relevant linked documentation pages from that entrypoint before answering or implementing Pi-specific requests.
- Prefer Pi docs over repository-local assumptions when explaining Pi behavior, commands, settings, skills, extensions, themes, SDK usage, or prompt-template behavior.

## Scope

This skill is for switching the agent's operating mode, not for modifying the current repository.

## Notes

If the user wants a prompt-template command instead of a skill command, create a prompt template named `pi.md` separately.