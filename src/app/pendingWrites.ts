import type { Data, Table } from '../shared/model'

export interface PendingWrite {
  id: string
  table: Table
  signature: string
  createdAt: string
}

export interface PendingGoal {
  day: string
  water: number
  calories: number
}

const keyFor = (user: string) => `fitreak:pending:${user}`
const goalKeyFor = (user: string) => `fitreak:pending-goal:${user}`

export function readPendingWrite(user: string): PendingWrite | null {
  try {
    const raw = localStorage.getItem(keyFor(user))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PendingWrite>
    if (
      typeof parsed.id === 'string' &&
      typeof parsed.table === 'string' &&
      typeof parsed.signature === 'string'
    ) {
      return parsed as PendingWrite
    }
    return null
  } catch {
    return null
  }
}

export function writePendingWrite(user: string, entry: PendingWrite): void {
  try {
    localStorage.setItem(keyFor(user), JSON.stringify(entry))
  } catch {
    /* storage blocked */
  }
}

export function clearPendingWrite(user: string): void {
  try {
    localStorage.removeItem(keyFor(user))
  } catch {
    /* storage blocked */
  }
}

export function reconcilePendingWrite(user: string, data: Data): boolean {
  const pending = readPendingWrite(user)
  if (!pending) return false
  const rows = data[pending.table] as Array<{ id: string }> | undefined
  if (rows?.some((r) => r.id === pending.id)) {
    clearPendingWrite(user)
    return true
  }
  return false
}

export function readPendingGoal(user: string): PendingGoal | null {
  try {
    const raw = localStorage.getItem(goalKeyFor(user))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PendingGoal>
    if (
      typeof parsed.day === 'string' &&
      typeof parsed.water === 'number' &&
      typeof parsed.calories === 'number'
    ) {
      return parsed as PendingGoal
    }
    return null
  } catch {
    return null
  }
}

export function writePendingGoal(user: string, goal: PendingGoal): void {
  try {
    localStorage.setItem(goalKeyFor(user), JSON.stringify(goal))
  } catch {
    /* storage blocked */
  }
}

export function clearPendingGoal(user: string): void {
  try {
    localStorage.removeItem(goalKeyFor(user))
  } catch {
    /* storage blocked */
  }
}

export function hasPendingPersistence(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      if (
        (key.startsWith('fitreak:pending:') || key.startsWith('fitreak:pending-goal:')) &&
        Boolean(localStorage.getItem(key))
      ) {
        return true
      }
    }
    return false
  } catch {
    return false
  }
}
