import { Check, Pill } from '@phosphor-icons/react'
import type { ResolvedSupplementDose } from './useSupplementLogging'

export interface SupplementDoseTileProps {
  dose: ResolvedSupplementDose
  onToggle: (dose: ResolvedSupplementDose) => void
}

export function SupplementDoseTile({ dose, onToggle }: SupplementDoseTileProps) {
  const { s, slot, isTaken, isUpcoming, isSaving } = dose
  const timeShort = slot.slice(0, 5)

  return (
    <button
      type="button"
      className={`supplement-tile${isUpcoming ? ' is-upcoming' : ''}`}
      aria-pressed={isUpcoming ? undefined : isTaken}
      aria-busy={isSaving || undefined}
      aria-label={
        isUpcoming
          ? `${s.name} at ${timeShort}, upcoming`
          : isTaken
            ? `${s.name} at ${timeShort}, taken. Tap to undo`
            : `${s.name} at ${timeShort}, pending. Tap to mark taken`
      }
      disabled={isSaving || isUpcoming}
      onClick={() => onToggle(dose)}
    >
      <span className="supplement-tile-icon" aria-hidden="true">
        <Pill size={18} weight={isTaken ? 'fill' : 'duotone'} />
      </span>
      <span className="supplement-tile-body">
        <span className="supplement-tile-name">{s.name}</span>
        <span className="supplement-tile-meta">
          {isUpcoming ? `${timeShort} · Upcoming` : timeShort}
        </span>
      </span>
      <span className="supplement-tile-check" aria-hidden="true">
        <Check size={13} weight="bold" />
      </span>
    </button>
  )
}
