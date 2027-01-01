import { useRef, useState } from 'react'
import type { Store } from '../app/context'
import { doses } from './activity'
import { localTime, type Data, type Profile, type Row } from './model'

export interface ResolvedSupplementDose {
  s: Row<'supplements'>
  slot: string
  log: Row<'intakes'> | undefined
  doseKey: string
  isTaken: boolean
  isUpcoming: boolean
  isSaving: boolean
}

export function useSupplementLogging(
  data: Data,
  p: Profile,
  today: string,
  save: Store['save'],
) {
  const [optimisticIntakes, setOptimisticIntakes] = useState<Record<string, boolean>>({})
  const [savingDoses, setSavingDoses] = useState<Set<string>>(() => new Set())
  const savingRef = useRef<Set<string>>(new Set())

  const supp = doses(data, today).filter((x) => !x.s.archived)
  const nowTime = localTime(new Date(), p.zone || undefined)

  const resolvedDoses: ResolvedSupplementDose[] = supp.map(({ s, slot, log }) => {
    const doseKey = `${s.id}:${slot}`
    const isTaken = doseKey in optimisticIntakes ? optimisticIntakes[doseKey] : Boolean(log)
    const isUpcoming = !isTaken && slot.slice(0, 5) > nowTime
    const isSaving = savingDoses.has(doseKey)
    return { s, slot, log, doseKey, isTaken, isUpcoming, isSaving }
  })

  const takenCount = resolvedDoses.filter((x) => x.isTaken).length

  async function toggleDose(dose: ResolvedSupplementDose) {
    const { doseKey, s, slot, log, isTaken } = dose
    if (savingRef.current.has(doseKey)) return
    savingRef.current.add(doseKey)
    setSavingDoses((prev) => new Set(prev).add(doseKey))
    setOptimisticIntakes((prev) => ({ ...prev, [doseKey]: !isTaken }))
    try {
      if (isTaken) {
        if (log) await save('intakes', log, 'undo', true)
      } else {
        await save('intakes', { slot, supplement_id: s.id }, 'taken')
      }
    } finally {
      setOptimisticIntakes((prev) => {
        if (!(doseKey in prev)) return prev
        const next = { ...prev }
        delete next[doseKey]
        return next
      })
      savingRef.current.delete(doseKey)
      setSavingDoses((prev) => {
        const next = new Set(prev)
        next.delete(doseKey)
        return next
      })
    }
  }

  return {
    resolvedDoses,
    takenCount,
    totalCount: resolvedDoses.length,
    toggleDose,
  }
}
