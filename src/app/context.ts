import { createContext, useContext } from 'react'
import type { Data, Table, Input, Profile } from '../shared/model'
export type Cue =
  | 'action'
  | 'start'
  | 'done'
  | 'skip'
  | 'undo'
  | 'weight'
  | 'water'
  | 'meal'
  | 'taken'
  | 'goal'
  | 'finish'
  | 'record'
  | 'milestone'
  | 'error'
export type Store = {
  data: Data
  p: Profile
  today: string
  applyStarter: (days: number[], finish: boolean) => Promise<boolean>
  busy: boolean
  failure?: string
  save: <K extends Table>(k: K, v: Input<K>, cue?: Cue, remove?: boolean) => Promise<boolean>
  notice: (message: string) => void
}
export const Context = createContext<Store | null>(null)
export function useFit() {
  const value = useContext(Context)
  if (!value) throw Error('Missing provider')
  return value
}
