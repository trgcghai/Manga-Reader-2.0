export function mediaUrl(path: string): string {
  const base = (import.meta.env.VITE_MEDIA_BASE_URL ?? '').replace(/\/+$/, '')
  return base + '/' + path.replace(/^\/+/, '')
}
