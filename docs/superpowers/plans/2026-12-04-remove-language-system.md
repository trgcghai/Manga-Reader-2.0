# Remove Language System Implementation Plan

> **For agentic workers:** Implement this plan task-by-task in the current branch. Steps use checkbox (`- [ ]`) syntax for tracking. Do not commit unless asked.

**Goal:** Remove the backend Language entity/API and represent translation languages as strings selected from a local frontend list.

**Architecture:** Keep translation language as a required string column, preserve the chapter/language/translator uniqueness rule, and remove all runtime dependence on the Language module. The frontend will share one local list of display-name options for create and edit; the backend accepts any non-empty string. No migration will preserve existing language data; applying the change to an existing database requires a reset.

**Tech Stack:** NestJS, TypeORM, class-validator, React, TanStack Query, Vitest, Jest.

---

## File Map

- Modify `backend/src/modules/manga/entities/translation.entity.ts` to store `language: string`.
- Modify `backend/src/modules/manga/dto/translation.dto.ts`, `backend/src/modules/manga/dto/manga.dto.ts`, and `backend/src/modules/manga/dto/chapter.dto.ts` so translation requests and responses use strings.
- Modify `backend/src/modules/manga/services/translation.service.ts`, `backend/src/modules/manga/services/chapter.service.ts`, and `backend/src/modules/manga/repositories/translation.repository.ts` to read, write, compare, and query language strings.
- Remove the Language module under `backend/src/modules/language/`, `backend/src/common/seed/language.seed.ts`, and `backend/src/common/constants/language.constant.ts`; remove module registrations in `backend/src/app.module.ts` and `backend/src/modules/manga/manga.module.ts`.
- Update `backend/src/modules/manga/services/translation.service.spec.ts` and `backend/test/manga.e2e-spec.ts` for string-based translation behavior.
- Modify `frontend/src/services/api/mangaApi.ts`; remove `frontend/src/services/api/languageApi.ts` and `frontend/src/hooks/useLanguages.ts`.
- Create `frontend/src/constants/translationLanguages.ts` as the shared static option list.
- Modify `frontend/src/components/chapter/AddTranslationDialog.tsx` and `frontend/src/components/chapter/EditTranslationDialog.tsx` to use string values from the local list.
- Add or update focused frontend tests at `frontend/src/components/chapter/AddTranslationDialog.test.tsx` and `frontend/src/components/chapter/EditTranslationDialog.test.tsx`.

### Task 1: Specify the string-based backend contract

**Files:**
- Test: `backend/src/modules/manga/services/translation.service.spec.ts`
- Test: `backend/test/manga.e2e-spec.ts`

- [ ] **Step 1: Add a service test for string language values**

Update the translation fixture to use `language: 'Japanese'`. Add assertions that `findOne` returns that exact string and that an update accepts `language: 'German'` without looking up a language ID.

- [ ] **Step 2: Run the focused service test and confirm it fails**

Run from `backend/`:

```powershell
npm test -- --runInBand src/modules/manga/services/translation.service.spec.ts
```

Expected: FAIL because the entity, service, and DTO still require a Language relation and `languageId`.

- [ ] **Step 3: Add an e2e case for a string language**

In `backend/test/manga.e2e-spec.ts`, create a translation using `language: 'Japanese'`, retrieve it, and assert the response has `"language": "Japanese"` rather than a nested object.

- [ ] **Step 4: Run the focused e2e test and confirm it fails**

Run from `backend/`:

```powershell
npm run test:e2e -- --runInBand test/manga.e2e-spec.ts
```

Expected: FAIL because the current create/update API accepts language IDs and returns a Language object.

### Task 2: Replace the Language relation throughout the backend

**Files:**
- Modify: `backend/src/modules/manga/entities/translation.entity.ts`
- Modify: `backend/src/modules/manga/dto/translation.dto.ts`
- Modify: `backend/src/modules/manga/dto/manga.dto.ts`
- Modify: `backend/src/modules/manga/dto/chapter.dto.ts`
- Modify: `backend/src/modules/manga/services/translation.service.ts`
- Modify: `backend/src/modules/manga/services/chapter.service.ts`
- Modify: `backend/src/modules/manga/repositories/translation.repository.ts`
- Test: `backend/src/modules/manga/services/translation.service.spec.ts`
- Test: `backend/test/manga.e2e-spec.ts`

- [ ] **Step 1: Change the entity field and preserve uniqueness**

Replace the `ManyToOne` Language relation in `translation.entity.ts` with:

```typescript
@Column()
language: string;
```

Keep `@Unique(['chapter', 'language', 'translator'])`.

- [ ] **Step 2: Change DTO fields to strings**

In `UpdateTranslationDto`, replace `languageId?: number` with:

```typescript
@ApiPropertyOptional({ example: 'Japanese' })
@IsOptional()
@IsString()
@MinLength(1)
language?: string;
```

Change translation response DTOs in `translation.dto.ts` and `manga.dto.ts` to expose `language: string`. Change the chapter-creation DTO to accept the same required non-empty string instead of `languageId`.

- [ ] **Step 3: Remove Language service lookups and compare string values**

Update translation creation, update, reader matching, and adjacent-translation lookup in `translation.service.ts` and `chapter.service.ts` to use the string value directly. Change repository lookup parameters in `translation.repository.ts` from numeric language IDs to strings. Preserve duplicate detection using chapter ID, language string, and translator ID.

- [ ] **Step 4: Run backend focused tests**

Run from `backend/`:

```powershell
npm test -- --runInBand src/modules/manga/services/translation.service.spec.ts
npm run test:e2e -- --runInBand test/manga.e2e-spec.ts
```

Expected: PASS with string-valued translation languages and unchanged duplicate-conflict behavior.

### Task 3: Remove backend Language registration and seed code

**Files:**
- Delete: `backend/src/modules/language/`
- Delete: `backend/src/common/seed/language.seed.ts`
- Delete: `backend/src/common/constants/language.constant.ts`
- Modify: `backend/src/app.module.ts`
- Modify: `backend/src/modules/manga/manga.module.ts`

- [ ] **Step 1: Remove Language module imports and providers**

Remove `LanguageModule` and `LanguageSeedService` registrations from the application and manga modules, and remove any `TypeOrmModule.forFeature([Language])` registration.

- [ ] **Step 2: Delete the unused module, entity, seed, and constants**

Delete the listed Language module directory and seed/constant files after all production references have been removed.

- [ ] **Step 3: Run backend build and focused tests**

Run from `backend/`:

```powershell
npm test -- --runInBand src/modules/manga/services/translation.service.spec.ts
npm run build
```

Expected: PASS with no remaining import or dependency on the Language module.

### Task 4: Replace frontend API language fetching with static choices

**Files:**
- Modify: `frontend/src/services/api/mangaApi.ts`
- Delete: `frontend/src/services/api/languageApi.ts`
- Delete: `frontend/src/hooks/useLanguages.ts`
- Create: `frontend/src/constants/translationLanguages.ts`
- Modify: `frontend/src/components/chapter/AddTranslationDialog.tsx`
- Modify: `frontend/src/components/chapter/EditTranslationDialog.tsx`
- Test: `frontend/src/components/chapter/AddTranslationDialog.test.tsx`
- Test: `frontend/src/components/chapter/EditTranslationDialog.test.tsx`

- [ ] **Step 1: Add behavior tests for create and edit selectors**

Verify the create and edit forms show `Vietnamese`, `English`, `Japanese`, and `German` without waiting for or calling a language query. Verify a selected label is sent as `language`, not `languageId`.

- [ ] **Step 2: Run the focused frontend tests and confirm they fail**

Run from `frontend/`:

```powershell
npm test -- src/components/chapter/AddTranslationDialog.test.tsx src/components/chapter/EditTranslationDialog.test.tsx
```

Expected: FAIL because the dialogs currently depend on `useLanguageList()` and language IDs.

- [ ] **Step 3: Add the shared static list**

Create `frontend/src/constants/translationLanguages.ts`:

```typescript
export const translationLanguages = [
  'Vietnamese',
  'English',
  'Japanese',
  'German',
] as const
```

- [ ] **Step 4: Update API types and both dialogs**

Change translation response and update payload types in `mangaApi.ts` to use `language: string`. Use `translationLanguages` in both dialogs, remove `useLanguageList()` and loading states, and bind the selected value directly to the string.

- [ ] **Step 5: Remove the obsolete API and hook**

Delete `languageApi.ts` and `useLanguages.ts` once no frontend imports remain.

- [ ] **Step 6: Run focused frontend tests and build**

Run from `frontend/`:

```powershell
npm test -- src/components/chapter/AddTranslationDialog.test.tsx src/components/chapter/EditTranslationDialog.test.tsx
npm run build
```

Expected: PASS; create and edit work without a language API request.

### Task 5: Verify the full language-removal workstream

- [ ] **Step 1: Run backend tests and build**

From `backend/`, run:

```powershell
npm test -- --runInBand
npm run build
```

Expected: PASS.

- [ ] **Step 2: Run frontend tests and build**

From `frontend/`, run:

```powershell
npm test
npm run build
```

Expected: PASS.

- [ ] **Step 3: Check whitespace and inspect changed files**

From the repository root, run:

```powershell
git diff --check
```

Expected: no whitespace errors. Do not reset or migrate an existing database as part of this work; database reset is an explicit deployment prerequisite.
