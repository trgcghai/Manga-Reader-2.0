import { z } from 'zod'

const mappingPath = z.string().trim().max(250)
const sourceUrl = z
  .string()
  .max(2048)
  .refine((template) => {
    if (
      !/^https:\/\/[^/?#{}]+(?:[/?]|$)/i.test(template) ||
      /[\\\s]/.test(template)
    )
      return false
    try {
      const url = new URL(template.replaceAll('{title}', 'sample'))
      return !url.username && !url.password && !template.includes('#')
    } catch {
      return false
    }
  }, 'Enter an HTTPS URL. Use {title} only in its path or query.')

export const sourceFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a source name.').max(120),
    url: sourceUrl,
    type: z.enum(['json', 'html']),
    coverUrlPrefix: z.string().max(2048).optional(),
    mapping: z.object({
      title: mappingPath.min(1, 'Enter a title mapping.'),
      items: mappingPath.optional(),
      authors: mappingPath.optional(),
      genres: mappingPath.optional(),
      status: mappingPath.optional(),
      description: mappingPath.optional(),
      alternativeTitles: mappingPath.optional(),
      coverPath: mappingPath.optional(),
    }),
  })
  .superRefine(({ type, mapping }, ctx) => {
    if (type === 'html' && !mapping.items) {
      ctx.addIssue({
        code: 'custom',
        path: ['mapping', 'items'],
        message: 'Enter a result selector for HTML.',
      })
    }
    for (const [key, value] of Object.entries(mapping)) {
      if (!value) continue
      if (type === 'json' && !/^[\w-]+(?:\.[\w-]+)*$/.test(value)) {
        ctx.addIssue({
          code: 'custom',
          path: ['mapping', key],
          message: 'Use dot-separated JSON property names.',
        })
      }
      if (type === 'html') {
        try {
          document.createDocumentFragment().querySelector(value)
        } catch {
          ctx.addIssue({
            code: 'custom',
            path: ['mapping', key],
            message: 'Enter a valid CSS selector.',
          })
        }
      }
    }
  })
