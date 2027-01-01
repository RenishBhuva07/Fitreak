import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Bell, Clock, Plus, X } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { ErrorState } from '../shared/ErrorState'
import { TimePicker } from '../shared/Pickers'
import {
  FormActions,
  FormContainer,
  FormError,
  FormPage,
  FormSection,
} from '../shared/FormLayout'
import { UnsavedChangesDialog } from '../shared/ConfirmationDialog'
import { useUnsavedChangesGuard } from '../shared/useUnsavedChangesGuard'
import { days, shift } from '../shared/model'

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6] as const
const DEFAULT_TIME = '09:00'

function formatTimeDisplay(value: string): string {
  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/)
  if (!match) return value
  const h24 = Number(match[1])
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${match[2]} ${period}`
}

function formatFrequencySummary(selectedDays: number[]): string {
  if (selectedDays.length === 0) return 'Select at least one day.'
  if (selectedDays.length === 7) return 'Every day.'
  if (selectedDays.length === 1) return '1 day per week.'
  return `${selectedDays.length} days per week.`
}

function getNextSuggestedTime(existing: string[]): string {
  for (const candidate of ['09:00', '13:00', '18:00', '21:00']) {
    if (!existing.includes(candidate)) return candidate
  }
  return DEFAULT_TIME
}

export default function SupplementForm() {
  const { data, today, busy, save } = useFit()
  const { supplementId } = useParams()
  const navigate = useNavigate()

  const isEdit = Boolean(supplementId)
  const existing = useMemo(
    () => (supplementId ? data.supplements.find((item) => item.id === supplementId) : undefined),
    [data.supplements, supplementId],
  )

  const latestSchedule = existing?.history.at(-1)
  const backTo = isEdit && existing ? `/supplements/${existing.id}` : '/supplements'

  const [name, setName] = useState(existing?.name ?? '')
  const [dose, setDose] = useState(existing?.dose ?? '')
  const [selectedDays, setSelectedDays] = useState<number[]>(() =>
    latestSchedule ? [...latestSchedule.days].sort((a, b) => a - b) : [...ALL_DAYS],
  )
  const [times, setTimes] = useState<string[]>(() =>
    latestSchedule?.times.length ? [...latestSchedule.times].sort() : [DEFAULT_TIME],
  )
  const [remind, setRemind] = useState(existing?.remind ?? false)
  const [validationError, setValidationError] = useState('')
  const [timeError, setTimeError] = useState('')
  const [dirty, setDirty] = useState(false)

  const submittingRef = useRef(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const weekdaysRef = useRef<HTMLDivElement>(null)
  const addTimeRef = useRef<HTMLButtonElement>(null)

  const { confirmOpen, keepEditing, discardAndLeave, allowNextNavigation } =
    useUnsavedChangesGuard({ dirty, disabled: busy })

  if (isEdit && !existing) {
    return (
      <ErrorState
        kind="not-found"
        title="Supplement not found."
        description="This supplement may have been removed."
        primaryLabel="Back to Supplements"
        primaryTo="/supplements"
      />
    )
  }

  const allSelected = selectedDays.length === 7

  function toggleDay(dayIndex: number) {
    setDirty(true)
    setValidationError('')
    setSelectedDays((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort((a, b) => a - b),
    )
  }

  function toggleAllDays() {
    setDirty(true)
    setValidationError('')
    setSelectedDays(allSelected ? [] : [...ALL_DAYS])
  }

  function handleUpdateTime(index: number, nextTime: string) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime)) return
    const duplicate = times.some((t, i) => i !== index && t === nextTime)
    if (duplicate) {
      setTimeError(`${formatTimeDisplay(nextTime)} is already in the schedule.`)
      return
    }
    setTimeError('')
    setValidationError('')
    setDirty(true)
    setTimes((prev) => prev.map((t, i) => (i === index ? nextTime : t)).sort())
  }

  function handleAddTime(nextTime: string) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime)) return
    if (times.includes(nextTime)) {
      setTimeError(`${formatTimeDisplay(nextTime)} is already in the schedule.`)
      return
    }
    setTimeError('')
    setValidationError('')
    setDirty(true)
    setTimes((prev) => [...prev, nextTime].sort())
  }

  function handleRemoveTime(index: number) {
    if (times.length <= 1) {
      setTimeError('Keep at least one dose time.')
      return
    }
    setTimeError('')
    setValidationError('')
    setDirty(true)
    setTimes((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submittingRef.current || busy) return

    const trimmedName = name.trim()
    const trimmedDose = dose.trim()
    const sortedDays = [...new Set(selectedDays)].sort((a, b) => a - b)
    const sortedTimes = [...new Set(times)].sort()

    if (!trimmedName) {
      setValidationError('Enter a supplement name.')
      nameRef.current?.focus()
      return
    }
    if (sortedDays.length === 0) {
      setValidationError('Select at least one day.')
      const firstDayBtn = weekdaysRef.current?.querySelector('button')
      firstDayBtn?.focus()
      return
    }
    if (
      sortedTimes.length === 0 ||
      !sortedTimes.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
    ) {
      setValidationError('Add at least one valid dose time.')
      addTimeRef.current?.focus()
      return
    }

    setValidationError('')
    setTimeError('')
    submittingRef.current = true
    try {
      const from = isEdit ? shift(today, 1) : today
      const history = [
        ...(existing?.history ?? []).filter((x) => x.from < from),
        { days: sortedDays, times: sortedTimes, from },
      ]
      const ok = await save('supplements', {
        ...existing,
        history,
        name: trimmedName,
        dose: trimmedDose,
        archived: false,
        remind,
      })
      if (!ok) return

      allowNextNavigation()
      setDirty(false)
      navigate(backTo, { replace: true })
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <>
      <FormPage
        title={isEdit ? 'Edit supplement' : 'Add supplement'}
        backTo={backTo}
        introTitle={isEdit ? undefined : 'Build a stronger routine.'}
        introDescription={
          isEdit
            ? 'Schedule changes begin tomorrow.'
            : 'Small habits make a lasting difference.'
        }
      >
      <FormContainer dirty={dirty} onSubmit={handleSubmit}>
        <FormSection>
          <label className="form-field" htmlFor="supplement-name-input">
            Supplement name
            <input
              ref={nameRef}
              id="supplement-name-input"
              name="name"
              type="text"
              required
              autoComplete="off"
              maxLength={80}
              placeholder="e.g. Vitamin D3"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setValidationError('')
                setDirty(true)
              }}
            />
          </label>

          <label className="form-field" htmlFor="supplement-dose-input">
            Dose (optional)
            <input
              id="supplement-dose-input"
              name="dose"
              type="text"
              autoComplete="off"
              maxLength={80}
              placeholder="e.g. 1 capsule"
              value={dose}
              onChange={(e) => {
                setDose(e.target.value)
                setDirty(true)
              }}
            />
          </label>
        </FormSection>

        <FormSection title="Frequency" divider>
          <div className="supp-frequency-head">
            <span
              className={`supp-frequency-summary${selectedDays.length === 0 ? ' is-invalid' : ''}`}
              aria-live="polite"
            >
              {formatFrequencySummary(selectedDays)}
            </span>
            <button
              type="button"
              className="supp-frequency-toggle"
              onClick={toggleAllDays}
            >
              {allSelected ? 'Deselect all' : 'Every day'}
            </button>
          </div>

          <div
            ref={weekdaysRef}
            className="supp-weekday-grid"
            role="group"
            aria-label="Scheduled weekdays"
          >
            {ALL_DAYS.map((dayIndex) => {
              const selected = selectedDays.includes(dayIndex)
              return (
                <button
                  key={dayIndex}
                  type="button"
                  className={`supp-weekday-btn${selected ? ' is-selected' : ''}`}
                  aria-label={days[dayIndex]}
                  aria-pressed={selected}
                  onClick={() => toggleDay(dayIndex)}
                >
                  <span aria-hidden="true">{days[dayIndex][0]}</span>
                </button>
              )
            })}
          </div>
        </FormSection>

        <FormSection title="Dose times" divider>
          <div className="supp-times-list" role="list" aria-label="Dose times">
            {times.map((time, index) => (
              <div key={time} className="supp-time-row" role="listitem">
                <TimePicker
                  label={`Dose time ${index + 1}`}
                  value={time}
                  required
                  onChange={(next) => handleUpdateTime(index, next)}
                  triggerClassName="supp-time-edit"
                  triggerAriaLabel={`Edit dose time ${formatTimeDisplay(time)}`}
                  triggerContent={
                    <>
                      <Clock size={18} weight="duotone" aria-hidden="true" />
                      <span>{formatTimeDisplay(time)}</span>
                    </>
                  }
                />
                <button
                  type="button"
                  className="supp-time-remove"
                  aria-label={`Remove ${formatTimeDisplay(time)}`}
                  disabled={times.length <= 1}
                  onClick={() => handleRemoveTime(index)}
                >
                  <X size={16} weight="bold" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>

          <TimePicker
            label="Add dose time"
            value={getNextSuggestedTime(times)}
            required
            onChange={handleAddTime}
            buttonRef={addTimeRef}
            triggerClassName="supp-add-time-btn"
            triggerContent={
              <>
                <Plus size={16} weight="bold" aria-hidden="true" />
                <span>Add time</span>
              </>
            }
          />

          <FormError message={timeError} />
        </FormSection>

        <FormSection divider>
          <label className="supp-reminder-row">
            <span className="supp-reminder-icon" aria-hidden="true">
              <Bell size={20} weight="duotone" />
            </span>
            <span className="supp-reminder-copy">
              <strong>Reminders</strong>
              <small>Remind me at scheduled times.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={remind}
              onChange={(e) => {
                setRemind(e.target.checked)
                setDirty(true)
              }}
            />
          </label>
        </FormSection>

        <FormError message={validationError} />

        <FormActions
          primaryLabel={isEdit ? 'Save changes' : 'Save supplement'}
          busy={busy}
          cancelTo={backTo}
        />
      </FormContainer>
    </FormPage>

    <UnsavedChangesDialog
      open={confirmOpen}
      onKeepEditing={keepEditing}
      onDiscard={() => discardAndLeave(backTo)}
    />
  </>
  )
}
