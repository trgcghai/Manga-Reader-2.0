# Chapter Key Implementation Plan

**Goal:** Support the approved optional manga Chapter key, only in ChapterList translation rows.
**Architecture:** Nullable manga `chapterKey`, exposed by the API and editable in MangaForm. ChapterList receives it as a prop and falls back to Chapter. Existing database synchronization adds the nullable column.
**Tech Stack:** NestJS, TypeORM, React, TanStack Form, Jest, Vitest.
**Spec:** Approved conversation design: trim spaces, preserve case, allow clearing, leave headings and reader unchanged.

- [x] Add regression coverage for custom label and null/empty/whitespace fallback; retain CH. heading.
- [x] Add nullable entity field, validated DTO fields, response mapping, create normalization and update/clear persistence. Test service and repository behavior.
- [x] Add optional form field and create/edit payload wiring; pass manga key only to ChapterList.
- [x] Run focused tests, formatting/lint and package builds; inspect final diff.
