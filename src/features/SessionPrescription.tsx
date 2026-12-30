import { useState } from 'react'
import { Button, Sheet } from '../shared/ui'
import type { Move } from '../shared/model'
import Prescription from './Prescription'

export function PrescriptionSummary({ move }: { move: Move }) {
  if (move.kind === 'run')
    return (
      <p>
        {(move.seconds ?? 0) / 60} min{move.speed != null && ' · ' + move.speed + ' km/h'}
        {move.incline != null && ' · ' + move.incline + '% incline'}
      </p>
    )
  return (
    <ol>
      {move.series?.map((set, i) => (
        <li key={i}>
          {set.reps} reps{set.kg != null && ' · ' + set.kg + ' kg'}
        </li>
      ))}
    </ol>
  )
}

export function SessionPrescription({
  move,
  save,
}: {
  move: Move
  save: (move: Move) => Promise<boolean>
}) {
  const [draft, setDraft] = useState<Move | null>(null)
  return (
    <>
      <Button onClick={() => setDraft(move)}>Edit this exercise</Button>
      {draft && (
        <Sheet title={move.name} close={() => setDraft(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (await save(draft)) setDraft(null)
            }}
          >
            <Prescription move={draft} change={setDraft} />
            <Button>Save exercise</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
