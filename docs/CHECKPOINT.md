# Checkpoint

**Slice:** open-issue sweep — #229, #228, #230 all merged to develop and closed. Zero open GitHub issues.

**Done:**
- #229 (PR #231, merge ae7518669): numeric-string categories are band; `xType`/`yType` override; heatmap bands both axes. Coverage fix ff4ab4378 (getters pinned in update-contract table).
- #228 (PR #232, merge 1a611a71c): StatCard `size` sm/md/lg (`data-size`, base CSS), `ShellStat.size` passthrough.
- #230 (PR #233, merge 6f3e5a705): facet y domain includes zero for bar/area via `getFacetDomains` `includeZeroY`, set by FacetPlot.

**Remaining:** none for these issues. Sensei migrates its StatCard override to `size="sm"` on release (#228). Horizontal-bar facet x-domain zero baseline is a possible follow-up (noted on #233), not filed.

**Next command:** none — awaiting user direction.

**Open questions (user):** none. Qlty GitHub App removed; CI upload gated off by the unset `QLTY_ENABLED` variable.

**Known-broken:** none. Issues were closed manually — PR bases were `develop`, not default `main`, so `Closes #NNN` did not auto-fire. Sensei MCP daemon down, so no `/sensei:checkpoint` call; this file + journal are the record. App svelte-check reads ui's built dist — rebuild `packages/ui` after type changes there.
