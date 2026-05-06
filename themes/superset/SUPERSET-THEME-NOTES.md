# Superset Theme Notes

Last edited: 2026-05-04
Status: Scratch / reference note

## Why this exists

Notes from iterating on Superset custom themes while trying to match a Pi theme.
This is not canonical product documentation; it is a practical reference so the
same token-discovery work does not need to be repeated.

## Main finding

The simple Superset custom theme example in the public docs is too shallow for
serious UI tuning.

A richer exported/imported theme can include many more UI keys, including
sidebar-specific tokens.

A useful real-world example was:

- `~/Downloads/catppuccin-mocha.json`

That file showed that Superset can support tokens like:

- `sidebar`
- `sidebarForeground`
- `sidebarPrimary`
- `sidebarPrimaryForeground`
- `sidebarAccent`
- `sidebarAccentForeground`
- `sidebarBorder`
- `sidebarRing`
- `cardForeground`
- `popover`
- `popoverForeground`
- `secondary`
- `secondaryForeground`
- `mutedForeground`
- `accentForeground`
- `tertiary`
- `tertiaryActive`
- `input`
- `ring`
- `highlightMatch`
- `highlightActive`

## Important caution

Even when those richer keys exist, a specific Superset instance may still:

- derive visible chrome from a smaller computed palette
- cache theme state in ways that hide differences
- ignore some tokens for some UI areas
- make one token appear to affect multiple surfaces

In practice, several generated variants looked nearly identical, which suggests:

- some visible UI regions are not controlled one-to-one by the obvious JSON keys
- the importer may behave more like a palette seed than a strict component map
- exported/base themes from the running app are likely more trustworthy than the minimal docs example

## Most useful tokens to test first

For sidebar / left nav:

- `sidebar`
- `sidebarForeground`
- `sidebarPrimary`
- `sidebarAccent`
- `sidebarBorder`

For general chrome:

- `background`
- `card`
- `popover`
- `secondary`
- `muted`
- `accent`
- `border`

For highlight / selection behavior:

- `tertiaryActive`
- `highlightActive`
- `highlightMatch`
- `ring`

For title emphasis:

- `primary`
- `primaryForeground`
- `sidebarPrimary`
- `sidebarPrimaryForeground`

For “disabled / grayed out” feel:

- `foreground`
- `mutedForeground`
- `secondaryForeground`
- `accentForeground`

## Practical lessons from testing

- `foreground` may influence more visible UI text/chrome than expected.
- `accent` can accidentally tint surfaces or make chrome feel lighter.
- `border` can make black surfaces feel blue or gray if it is not also dark.
- Keeping `background`, `card`, `panel`, and `border` aligned matters when trying to force a black UI.
- Sidebar-specific keys are worth trying, but they may not visibly map in every Superset build/state.

## Recommended workflow next time

1. Export the exact theme/base file from the running Superset instance.
2. Edit that exported file instead of relying only on the minimal docs example.
3. Change only a few tokens at a time.
4. Keep versioned variants while testing.
5. If differences do not appear, assume caching or computed-token derivation before assuming the JSON is wrong.

## Files generated during testing

Theme experiments were written under `~/Downloads/` during iteration.

## Summary

The biggest discovery was not a final perfect color value.
It was that Superset theme tuning benefits from working from a richer real theme
file rather than the minimal docs snippet, and that `foreground` / sidebar-related
tokens can behave less intuitively than expected.

## Current source of truth

Use `/Users/michael/Downloads/superset-theme-pi-vaporwave-sidebar-hard-black.json`
as the main editable baseline for the next round of testing.
