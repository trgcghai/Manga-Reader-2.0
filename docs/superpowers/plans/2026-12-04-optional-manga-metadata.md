# Optional Manga Metadata Implementation Plan

> **For agentic workers:** Implement this plan task-by-task in the current branch. Steps use checkbox (`- [ ]`) syntax for tracking. Do not commit unless asked.

**Goal:** Allow manga creation without authors or genres and render missing metadata safely throughout the frontend.

**Architecture:** Keep author and genre relations unchanged when supplied, but treat omitted and empty selections as no associations. Update the frontend form and response types to reflect missing values, and display a neutral “Not specified” placeholder wherever authors or genres are shown.

**Tech Stack:** NestJS, TypeORM, class-validator, React, TanStack Form, Zod, Vitest, Jest.

---

## File Map

- Modify `backend/src/modules/manga/dto/manga.dto.ts` to allow omitted and empty author/genre arrays on create.
- Modify `backend/src/modules/manga/services/manga.service.ts` to treat omitted arrays as no associations.
- Update `backend/test/manga.e2e-spec.ts` to cover manga creation without authors and genres.
- Modify `frontend/src/components/manga/MangaForm.tsx` to remove required validation and indicators.
- Modify `frontend/src/services/api/mangaApi.ts` to represent possibly absent author/genre arrays.
- Modify `frontend/src/components/manga/MangaCard.tsx` and `frontend/src/components/manga/MangaDetailHeader.tsx` to render the approved placeholder.
- Add focused tests at `frontend/src/components/manga/MangaForm.test.tsx`, `frontend/src/components/manga/MangaCard.test.tsx`, and `frontend/src/components/manga/MangaDetailHeader.test.tsx`.

### Task 1: Specify optional create behavior in backend tests

**Files:**
- Test: `backend/test/manga.e2e-spec.ts`

- [ ] **Step 1: Add e2e cases for absent and empty metadata**

Post a valid manga body containing `title` and `status` but no `authors` or `genres`. Assert the request succeeds and the returned manga has empty author and genre collections.

- [ ] **Step 2: Cover each field independently**

Create one manga with an author but no genres, and another with genres but no authors. Assert the provided collection is returned and the omitted collection is empty. Also submit empty arrays for both fields.

- [ ] **Step 3: Run the focused e2e test and confirm the empty-array case fails**

Run from `backend/`:

```powershell
npm run test:e2e -- --runInBand test/manga.e2e-spec.ts
```

Expected: FAIL because `@ArrayMinSize(1)` rejects empty arrays. Omission and one-field cases also establish that missing values do not break relation handling.

### Task 2: Make author and genre arrays safely optional in the backend

**Files:**
- Modify: `backend/src/modules/manga/dto/manga.dto.ts`
- Modify: `backend/src/modules/manga/services/manga.service.ts`
- Test: `backend/test/manga.e2e-spec.ts`

- [ ] **Step 1: Remove the non-empty-array constraint on create**

In `CreateMangaDto`, retain `@IsOptional()`, `@IsArray()`, and per-item string validation for `authors` and `genres`, but remove `@ArrayMinSize(1)` from those two fields. Leave `UpdateMangaDto` unchanged; it already permits optional and empty arrays.

- [ ] **Step 2: Normalize omitted values before relation handling**

In `MangaService.create`, use empty arrays for absent values:

```typescript
const authors = dto.authors ?? []
const genres = dto.genres ?? []
```

Use those arrays for the existing author/genre resolution and relation assignment so a missing field creates no association and never causes an iteration error.

- [ ] **Step 3: Run the focused e2e tests**

Run from `backend/`:

```powershell
npm run test:e2e -- --runInBand test/manga.e2e-spec.ts
```

Expected: PASS for omitted fields, empty arrays, and provided author/genre values.

### Task 3: Make the manga form fields optional

**Files:**
- Modify: `frontend/src/components/manga/MangaForm.tsx`
- Test: `frontend/src/components/manga/MangaForm.test.tsx`

- [ ] **Step 1: Add a form test for submitting without authors or genres**

Render the create form, fill only required manga fields, submit, and assert the create mutation is called without selected author and genre values. Also assert the two controls are not marked required.

- [ ] **Step 2: Run the focused form test and confirm it fails**

Run from `frontend/`:

```powershell
npm test -- src/components/manga/MangaForm.test.tsx
```

Expected: FAIL because author/genre fields are currently required by the form schema or UI.

- [ ] **Step 3: Remove required constraints from the form**

Change the author/genre schema fields to optional arrays with no minimum length, remove required indicators from their labels, and ensure the submit payload omits absent selections or sends empty arrays. Preserve validation for values that are provided.

- [ ] **Step 4: Run the focused form test**

Run from `frontend/`:

```powershell
npm test -- src/components/manga/MangaForm.test.tsx
```

Expected: PASS; a manga can be created without either field.

### Task 4: Render a placeholder for absent author/genre values

**Files:**
- Modify: `frontend/src/services/api/mangaApi.ts`
- Modify: `frontend/src/components/manga/MangaCard.tsx`
- Modify: `frontend/src/components/manga/MangaDetailHeader.tsx`
- Test: `frontend/src/components/manga/MangaCard.test.tsx`
- Test: `frontend/src/components/manga/MangaDetailHeader.test.tsx`

- [ ] **Step 1: Add component tests for absent values**

Test each component with `authors` and/or `genres` absent, `null`, and empty. Assert it renders “Not specified” and does not throw. Retain tests that confirm supplied names still render.

- [ ] **Step 2: Run the focused component tests and confirm they fail**

Run from `frontend/`:

```powershell
npm test -- src/components/manga/MangaCard.test.tsx src/components/manga/MangaDetailHeader.test.tsx
```

Expected: FAIL for absent/null fields until the render paths guard them.

- [ ] **Step 3: Represent absent collections in the API type**

Update the manga response type in `mangaApi.ts`:

```typescript
authors?: AuthorRef[] | null
genres?: GenreRef[] | null
```

- [ ] **Step 4: Add safe rendering with the approved placeholder**

In both components, check for a non-empty collection before rendering names; otherwise render “Not specified”. Do not change the layout or rendering of existing names.

- [ ] **Step 5: Run the focused component tests**

Run from `frontend/`:

```powershell
npm test -- src/components/manga/MangaCard.test.tsx src/components/manga/MangaDetailHeader.test.tsx
```

Expected: PASS for absent, null, empty, and populated author/genre values.

### Task 5: Verify the optional metadata workstream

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

Expected: no whitespace errors. Do not commit unless asked.
