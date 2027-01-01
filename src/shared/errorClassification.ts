export type ErrorKind =
  | 'chunk-load'
  | 'unexpected'
  | 'offline'
  | 'request'
  | 'session-expired'
  | 'not-found'

export type ChunkFailureSource = 'hmr' | 'chunk'

export function isChunkLoadError(error: unknown): boolean {
  const name = error instanceof Error ? error.name.toLowerCase() : ''
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const lower = message.toLowerCase()
  return (
    name === 'chunkloaderror' ||
    lower.includes('dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('loading css chunk') ||
    lower.includes('failed to fetch dynamically imported') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module')
  )
}

export function classifyChunkFailureSource(error: unknown): ChunkFailureSource | null {
  if (!isChunkLoadError(error)) return null
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const lower = message.toLowerCase()
  if (lower.includes('/src/') || lower.includes('?t=')) return 'hmr'
  return import.meta.env.DEV ? 'hmr' : 'chunk'
}

export function classifyError(
  error: unknown,
  isOnline = typeof navigator === 'undefined' ? true : navigator.onLine,
): ErrorKind {
  if (!isOnline) return 'offline'
  if (isChunkLoadError(error)) return 'chunk-load'

  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const lower = message.toLowerCase()
  if (
    lower.includes('access denied') ||
    lower.includes('jwt') ||
    lower.includes('session') ||
    lower.includes('unauthorized') ||
    lower.includes('42501') ||
    lower.includes('pgrst301')
  ) {
    return 'session-expired'
  }
  if (
    lower.includes('load failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('timeout')
  ) {
    return 'request'
  }
  return 'unexpected'
}

export function sanitizeErrorForLog(error: unknown): { name: string; message: string } {
  if (!(error instanceof Error)) {
    const text = typeof error === 'string' ? error : 'Unknown error'
    return { name: 'Error', message: text.replace(/\?[^\s)]+/g, '') }
  }
  // Strip query parameters (e.g. HMR ?t= timestamps or signed tokens) and email-like strings.
  const sanitizedMessage = error.message
    .replace(/\?[^\s)]+/g, '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
  return {
    name: error.name || 'Error',
    message: sanitizedMessage,
  }
}
