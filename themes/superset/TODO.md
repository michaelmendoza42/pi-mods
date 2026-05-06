# TODO

## Superset theme debugging

### Current working file

- `/Users/michael/Downloads/superset-theme-pi-vaporwave-sidebar-hard-black.json`

### Next steps

- [ ] Use the exported theme as the source of truth instead of the minimal docs example
- [ ] Patch one token cluster at a time in the exported file
- [ ] Re-test only a few tokens per variant so changes stay attributable
- [ ] Focus first on `sidebar`, `sidebarForeground`, `sidebarPrimary`, and `foreground`
- [ ] Verify whether `highlightActive` / `selection` affects the right-side contrast
- [ ] Keep `background`, `card`, `popover`, and `border` locked to black while testing
- [ ] Save each promising variant with a versioned filename under `~/Downloads/`
- [ ] Record any visible effect or no-op in `SUPERSET-THEME-NOTES.md`

## Notes

Reference note:
- `SUPERSET-THEME-NOTES.md`
