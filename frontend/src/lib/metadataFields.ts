import type { Field } from '#/services/api/metadataApi'

export const fieldLabels = {
  title: 'Title',
  alternativeTitles: 'Alternative titles',
  description: 'Description',
  authors: 'Authors',
  genres: 'Genres',
  status: 'Publication status',
} satisfies Record<Field, string>

export const fields = Object.keys(fieldLabels) as Field[]
