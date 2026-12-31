import { useSyncExternalStore } from 'react'

export const AVATAR_STORAGE_PREFIX = 'fitreak:avatar:'
export const AVATAR_EVENT = 'fitreak:avatar-change'
const MAX_AVATAR_FILE_BYTES = 8 * 1024 * 1024
const AVATAR_OUTPUT_SIZE = 256

export function readStoredAvatar(userId?: string): string | null {
  if (!userId) return null
  try {
    const value = localStorage.getItem(`${AVATAR_STORAGE_PREFIX}${userId}`)
    return value && value.trim() ? value : null
  } catch {
    return null
  }
}

export function writeStoredAvatar(userId: string | undefined, dataUrl: string | null): void {
  if (!userId) return
  try {
    if (dataUrl) {
      localStorage.setItem(`${AVATAR_STORAGE_PREFIX}${userId}`, dataUrl)
    } else {
      localStorage.removeItem(`${AVATAR_STORAGE_PREFIX}${userId}`)
    }
  } catch {
    /* storage blocked or quota exceeded */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AVATAR_EVENT, { detail: { userId, dataUrl } }))
  }
}

export function useStoredAvatar(userId?: string): string | null {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {}
      const onAvatarChange = (event: Event) => {
        const detail = (event as CustomEvent<{ userId?: string }>).detail
        if (!detail || detail.userId === userId) onStoreChange()
      }
      const onStorage = (event: StorageEvent) => {
        if (userId && event.key === `${AVATAR_STORAGE_PREFIX}${userId}`) onStoreChange()
      }
      window.addEventListener(AVATAR_EVENT, onAvatarChange)
      window.addEventListener('storage', onStorage)
      return () => {
        window.removeEventListener(AVATAR_EVENT, onAvatarChange)
        window.removeEventListener('storage', onStorage)
      }
    },
    () => readStoredAvatar(userId),
    () => null,
  )
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Couldn’t read the selected image.'))
    }
    reader.onerror = () => reject(new Error('Couldn’t read the selected image.'))
    reader.readAsDataURL(file)
  })
}

function cropSquareDataUrl(sourceUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve(sourceUrl)
      return
    }
    const img = new Image()
    img.onload = () => {
      try {
        const size = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height)
        if (!size) {
          resolve(sourceUrl)
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = AVATAR_OUTPUT_SIZE
        canvas.height = AVATAR_OUTPUT_SIZE
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(sourceUrl)
          return
        }
        const sx = Math.max(0, ((img.naturalWidth || img.width) - size) / 2)
        const sy = Math.max(0, ((img.naturalHeight || img.height) - size) / 2)
        ctx.drawImage(img, sx, sy, size, size, 0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      } catch {
        resolve(sourceUrl)
      }
    }
    img.onerror = () => resolve(sourceUrl)
    img.src = sourceUrl
  })
}

/** Validates and center-crops an image file into a square data URL for circular avatar display. */
export async function processAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Select a valid image file (PNG, JPG, or WebP).')
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    throw new Error('Image must be 8 MB or smaller.')
  }
  const rawUrl = await readFileAsDataUrl(file)
  return cropSquareDataUrl(rawUrl)
}
