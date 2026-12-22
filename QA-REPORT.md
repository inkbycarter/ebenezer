# Ebenezer v2.1 — QA report

## Checks performed

- `node --check app.js` — passed.
- `node --check enhancements.js` — passed.
- Loaded both scripts in a minimal browser-DOM test harness — passed.
- Rendered every navigation workspace in the harness — passed.
- Rendered every record form definition in the harness — passed.
- Rendered every workspace in the navigation model in the harness — passed.
- Exercised the study timer start → pause → resume → finish flow in the harness — passed; a saved study record was created and the active timer was cleared.
- Checked annual Bible plan chapter distribution for both arrangements:
  - 2025: 365 days, 1,189 chapters.
  - 2026: 365 days, 1,189 chapters.
  - 2028: 366 days, 1,189 chapters.
  - Sequential and parallel Old/New Testament arrangements both distribute all 1,189 chapters exactly once, from Genesis 1 through Revelation 22.

## Not performed

- Full real-browser end-to-end testing across Chrome, Firefox, Safari and mobile browsers.
- Live Supabase/database integration or authentication testing. Authentication and cloud sync are intentionally excluded from this release.
- Real device notification testing.
- GPS or health-device integration testing; those capabilities are not included.

## Important storage note

This release stores records locally in the browser. It does not synchronise across devices. Export a JSON backup before clearing browser data or moving to another browser profile.


## v2.2 refinement checks

- [x] Page title and visible brand updated to Ebenezer / Samuel wording.
- [x] Desktop sidebar navigation grouped into collapsible sections.
- [x] 1 Samuel 7:12 sidebar reminder preserved.
- [x] Forest Dark palette overridden with deeper, muted forest surfaces and warmer text.
- [x] Capture-phase Cancel handling added.
- [x] Settings reset actions added for Bible progress and all local test progress.
- [ ] Full browser interaction testing remains required.
- [ ] Supabase sync remains unimplemented pending a safe identity and RLS design.
