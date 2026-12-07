# Reader and library tools

Implement and commit three focused parts on the current branch:

1. Persist LTR/RTL reader preference; reverse horizontal arrow/tap navigation and double-page ordering without changing logical page numbers or vertical scrolling. Default remains LTR.
2. Add numeric chapter jump (including decimals) and oldest/newest sorting in ChapterList. Do not change read-state actions or add hide-read filtering.
3. Add explicit author/genre/reading-status filters and safe server-side sorting. Persist filters, search, pagination and sorting through nuqs in a client-only TanStack adapter subtree; preserve reload/back navigation. Keep API → hooks → UI layering.

Verify focused regressions, lint and builds per part. Existing generated route changes are outside this work. nuqs TanStack adapter is experimental; avoid SSR usage and test URL state independently.
