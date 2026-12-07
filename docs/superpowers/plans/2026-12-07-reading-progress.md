# Reading Progress Implementation Plan

**Goal:** Backend-only shared-profile progress, resume, chapter completion, unread counts and Continue Reading.
**Architecture:** Progress per translation, read state per chapter, cascading foreign keys. Backend summary selects resume targets. Client restores before saving, serializes requests and never queues offline writes. Existing TypeORM synchronization creates tables.
**Spec:** Approved conversation: completing any version reads chapter; manual read/unread/through; unread clears chapter positions; next unread uses matching language/group or prompts choice; caught-up shelf items return on new chapters; manga flags unchanged.

- [x] Backend entities, validated endpoints, transactional saves/manual controls, tested continuation rules.
- [x] Reader restoration and periodic/change saves, failure notice, page/scroll completion.
- [x] Homepage shelf, detail continuation/choice, chapter read controls/counts and error states.
- [x] Tests, builds, lint, independent review and fixes.

Review focus: loading never overwrites progress; completion persists until cleared; deleted translations and chapter gaps; version choice; failed saves visible without local retry queue. Concurrent devices use last server-accepted save.

## Verification and review

- Review identified overlapping saves and scroll layout restoration issues. Serialized flush regression reproduced the concurrent-write bug and now passes; router navigation awaits saves. Scroll layout changes remount at the logical page, covered by viewer tests.
- PostgreSQL smoke test passed using an isolated temporary schema, removed afterward: persistence, summaries/shelf queries, new chapters after caught-up, manual reset, cascading deletion.
- Feature unit/component and API validation tests pass; both package builds pass.
- Full suites retain unrelated failures: MangaForm tests expect the removed Chapter key control; FileModule default-endpoint test requires STORAGE_ENDPOINT. Frontend type checking also reports existing BatchImportDialog webkitdirectory and ui/field undefined-value errors.
- Backend remains one shared profile. No local retry queue, cloud sync, or reading-flag changes were added.
