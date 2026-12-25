export const COVER_ACCEPT: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
}

export const COVER_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const

export const MAX_COVER_FILE_SIZE = 10 * 1024 * 1024

export const TRANSLATION_ACCEPT: Record<string, string[]> = {
  'application/zip': ['.zip', '.cbz'],
}

export const TRANSLATION_MIME_TYPES = ['application/zip'] as const

export const TRANSLATION_EXTENSIONS = ['zip', 'cbz'] as const

export const MAX_TRANSLATION_FILE_SIZE = 150 * 1024 * 1024
