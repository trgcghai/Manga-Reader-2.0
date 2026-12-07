# Remove Language Module and Relax Manga Metadata

## Context

The backend currently exposes a Language API backed by a TypeORM entity and seed
data. Translations refer to that entity, and the frontend obtains language
choices through the API. Manga creation also currently requires author and
genre selections.

## Goal

Remove the backend Language module and store translation languages as strings.
Use a fixed language list in the frontend, make manga authors and genres
optional during creation, and render missing metadata safely.

## Design

- Remove the backend Language module, entity, repository, service, controller,
  seed service, language seed constants, and module/API consumers.
- Change `Translation.language` from a relation to a required string. Update
  create/update DTOs, response DTOs, and frontend API types to pass and return
  the string directly. Keep the existing uniqueness rule across chapter,
  language, and translator.
- Store display names rather than language codes. The frontend will provide the
  hard-coded options `Vietnamese`, `English`, `Japanese`, and `German`; the
  same list will be used in create and edit translation forms. Display the
  stored value directly.
- The backend will require a non-empty language string but will not enforce the
  frontend's four-option list. Other clients may submit any non-empty string.
- No migration will preserve existing Language rows or translation language
  associations. Resetting the database is acceptable.
- Make author and genre optional in the manga-create DTO and frontend
  validation/form. If omitted, create the manga without those associations.
  Keep the existing validation and persistence behavior when values are
  provided.
- Wherever author or genre values are displayed, handle `null`, `undefined`,
  and empty collections and show a neutral “Not specified” placeholder.

## Acceptance Criteria

1. The backend builds and no longer registers or exposes the Language module or
   Language API.
2. Translation create/update requests and responses use a language string, and
   the database entity has no Language relation.
3. Translation create and edit forms use the four local display-name options
   without fetching language data from the API.
4. The backend accepts any non-empty translation language string and rejects
   empty values.
5. Manga creation succeeds when author and/or genre are omitted, and existing
   behavior remains when either is provided.
6. Manga UI displays missing author and genre values with the neutral
   placeholder and does not fail for `null` or `undefined`.
7. Tests cover the changed DTO/API behavior, optional manga metadata, and
   frontend display/selector behavior.
8. No migration is added for existing language data; a database reset is
   required when applying the schema change to an existing database.

## Out of Scope

- Preserving or migrating existing language rows and translation associations.
- Restricting backend language values to the four frontend options.
- Removing or changing author and genre entities or their behavior outside
  manga creation and display of absent values.
