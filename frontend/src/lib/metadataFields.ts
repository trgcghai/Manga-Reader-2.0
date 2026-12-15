import type { Field } from '#/services/api/metadataApi'

export const fieldLabels = {
  title: 'Title',
  alternativeTitles: 'Alternative titles',
  description: 'Description',
  authors: 'Authors',
  genres: 'Genres',
  status: 'Publication status',
  coverPath: 'Cover image',
} satisfies Record<Field, string>

export const fields = Object.keys(fieldLabels) as Field[]

export const mappingExamples = {
  json: {
    items: 'hits',
    title: 'document.title',
    alternativeTitles: 'document.otherNames',
    description: 'document.synopsis',
    authors: 'document.authors',
    genres: 'document.tags',
    status: 'document.status',
    coverPath: 'document.poster',
  },
  html: {
    items: '.search-result',
    title: '.title',
    alternativeTitles: '.alternative-title',
    description: '.synopsis',
    authors: '.author',
    genres: '.genre',
    status: '.status',
    coverPath: 'img.cover',
  },
} satisfies Record<'json' | 'html', Record<Field | 'items', string>>
