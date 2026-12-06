/**
 * Cache-busting version appended to local /media/* assets at runtime.
 * Keeps raw paths in src/data/* untouched so filesystem unit tests still
 * match public/media/* directly while forcing browsers to bypass stale
 * immutable caches from earlier deployments.
 */
export const MEDIA_CACHE_VERSION = '20261126d'

export function mediaUrl(src: string, baseUrl?: string): string {
  if (!src || !src.startsWith('/media/')) {
    return src
  }
  const rawBase = baseUrl ?? import.meta.env.BASE_URL ?? '/'
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  const resolvedPath = `${normalizedBase}${src.replace(/^\/+/, '')}`
  const sep = resolvedPath.includes('?') ? '&' : '?'
  return `${resolvedPath}${sep}v=${MEDIA_CACHE_VERSION}`
}
