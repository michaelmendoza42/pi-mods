---
name: clean-up-chrome-devtools-mcp
description: Use when Chrome DevTools MCP has too many stale, abandoned, or leftover tabs/windows from earlier agent work. Cleans up browser pages safely so only the needed page(s) remain.
---

# Clean Up Chrome DevTools MCP

Use this skill when Chrome DevTools MCP has accumulated old tabs or stray pages
from previous runs and the browser should be tidied before or after testing.

## Goal

Reduce DevTools MCP browser clutter without accidentally closing the one page
that is still needed.

## Default workflow

1. Call `chrome_devtools_list_pages` to inspect all open pages.
2. Identify which page is actually needed right now.
3. If no safe keeper page exists, open a neutral one such as `about:blank` with
   `chrome_devtools_new_page` so the browser is allowed to close the rest.
4. Close abandoned pages with `chrome_devtools_close_page`.
5. Leave one intentional page open.
6. Report what was closed and what remains.

## Safety rules

- Never close pages blindly without first listing them.
- Remember: Chrome DevTools MCP cannot close the last remaining page.
- If all existing pages look disposable, open `about:blank` first, then close
  the old pages.
- Prefer keeping the page relevant to the current task, localhost app, or the
  page most recently selected.
- If a page might contain unsaved work or an in-progress flow, keep it unless
  the user explicitly wants a full reset.

## Good use cases

- many leftover localhost tabs from prior debugging
- stale production/docs tabs from earlier agent sessions
- a cluttered browser before starting a fresh verification pass
- cleanup after visual testing so the next agent starts from a sane state

## Suggested behavior

When invoked, the agent should actively perform the cleanup, not just recommend
it.

## Suggested reporting format

### Chrome DevTools MCP cleanup
- pages found
- pages closed
- page(s) kept
- any page intentionally preserved because it might still matter
