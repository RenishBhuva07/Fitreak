export type PhoneValidationResult =
  | { ok: true; e164: string }
  | { ok: false; error: string }

const INDIA_E164_RE = /^\+91([6-9]\d{9})$/
const INDIA_LOCAL_RE = /^[6-9]\d{9}$/

export function extractIndiaDigits(e164?: string | null): string {
  const trimmed = e164?.trim() ?? ''
  if (!trimmed) return ''
  const match = INDIA_E164_RE.exec(trimmed)
  if (match) return match[1]
  return trimmed.startsWith('+91') ? trimmed.slice(3) : trimmed
}

export function normalizeIndiaMobile(rawInput: string): PhoneValidationResult {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    return { ok: false, error: 'Enter a 10-digit Indian mobile number.' }
  }

  const stripped = trimmed.replace(/[\s().-]+/g, '')

  if (stripped.startsWith('+') && !stripped.startsWith('+91')) {
    return {
      ok: false,
      error: 'Only Indian (+91) mobile numbers are supported.',
    }
  }

  let national = stripped
  if (national.startsWith('+91')) {
    national = national.slice(3)
  } else if (national.length === 12 && national.startsWith('91')) {
    national = national.slice(2)
  } else if (national.length === 11 && national.startsWith('0')) {
    national = national.slice(1)
  }

  if (!/^\d+$/.test(national) || !INDIA_LOCAL_RE.test(national)) {
    return {
      ok: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
    }
  }

  return { ok: true, e164: `+91${national}` }
}

export function formatPhoneDisplay(e164?: string | null): string {
  const trimmed = e164?.trim() ?? ''
  if (!trimmed) return ''
  const match = INDIA_E164_RE.exec(trimmed)
  if (!match) return trimmed
  const digits = match[1]
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
}
