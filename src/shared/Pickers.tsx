import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { CalendarBlank, CaretLeft, CaretRight, Clock, X } from '@phosphor-icons/react'
import { dateLabel, days, local, shift, weekday } from './model'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function formatDateTrigger(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Select date'
  const year = value.slice(0, 4)
  return `${dateLabel(value)}, ${year}`
}

function formatMonthTrigger(value: string): string {
  const match = value.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  if (!match) return 'Select month'
  return `${MONTHS[Number(match[2]) - 1]} ${match[1]}`
}

function formatTimeDisplay(value: string): string {
  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/)
  if (!match) return 'Not set'
  const h24 = Number(match[1])
  const m = match[2]
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${m} ${period}`
}

function clampPopoverPosition(triggerRect: DOMRect, panelWidth: number, panelHeight: number) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const gap = 8
  const margin = 12

  let left = triggerRect.left
  if (left + panelWidth > vw - margin) {
    left = vw - panelWidth - margin
  }
  if (left < margin) left = margin

  const spaceBelow = vh - triggerRect.bottom - margin
  const spaceAbove = triggerRect.top - margin
  let top = triggerRect.bottom + gap
  if (spaceBelow < panelHeight && spaceAbove > spaceBelow) {
    top = Math.max(margin, triggerRect.top - panelHeight - gap)
  } else if (top + panelHeight > vh - margin) {
    top = Math.max(margin, vh - panelHeight - margin)
  }
  return { top, left }
}

function PickerDialog({
  open,
  title,
  triggerRef,
  onClose,
  children,
}: {
  open: boolean
  title: string
  triggerRef: React.RefObject<HTMLButtonElement | null>
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      const updatePosition = () => {
        if (window.innerWidth < 768) {
          setCoords(null)
          return
        }
        const trigger = triggerRef.current
        const panel = panelRef.current
        if (!trigger || !panel) return
        const rect = trigger.getBoundingClientRect()
        const pRect = panel.getBoundingClientRect()
        setCoords(
          clampPopoverPosition(rect, Math.min(pRect.width || 340, 360), pRect.height || 360),
        )
      }
      updatePosition()
      window.addEventListener('resize', updatePosition)
      window.addEventListener('scroll', updatePosition, true)
      return () => {
        window.removeEventListener('resize', updatePosition)
        window.removeEventListener('scroll', updatePosition, true)
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, triggerRef])

  useEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    return () => {
      if (trigger instanceof HTMLElement && document.contains(trigger)) {
        trigger.focus({ preventScroll: true })
      }
    }
  }, [open, triggerRef])

  if (!open) return null

  return (
    <dialog
      ref={dialogRef}
      className="picker-dialog"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose()
      }}
    >
      <section
        ref={panelRef}
        className="picker-surface"
        style={
          coords
            ? {
                position: 'fixed',
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                margin: 0,
              }
            : undefined
        }
      >
        <header className="picker-header">
          <h2>{title}</h2>
          <button type="button" aria-label={`Close ${title}`} className="icon" onClick={onClose}>
            <X size={18} weight="bold" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}

function daysInMonth(year: number, monthIndex: number): string[] {
  const ym = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
  const first = `${ym}-01`
  return Array.from({ length: 31 }, (_, i) => shift(first, i)).filter((d) => d.startsWith(ym))
}

function DateCalendarBody({
  value,
  onChange,
  onClose,
  min,
  max,
  today,
}: {
  value: string
  onChange: (value: string) => void
  onClose: () => void
  min?: string
  max?: string
  today?: string
}) {
  const todayStr = today ?? local()
  const initial = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayStr
  const [viewYear, setViewYear] = useState(() => Number(initial.slice(0, 4)))
  const [viewMonth, setViewMonth] = useState(() => Number(initial.slice(5, 7)) - 1)
  const [focusedDay, setFocusedDay] = useState(initial)

  function stepMonth(delta: number) {
    let m = viewMonth + delta
    let y = viewYear
    if (m < 0) {
      m = 11
      y -= 1
    } else if (m > 11) {
      m = 0
      y += 1
    }
    setViewMonth(m)
    setViewYear(y)
  }

  const monthDays = daysInMonth(viewYear, viewMonth)
  const leadingBlanks = monthDays.length ? weekday(monthDays[0]) : 0
  const canPrevMonth = !min || `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01` > min
  const canNextMonth = !max || (monthDays.length > 0 && monthDays[monthDays.length - 1] < max)
  const todayDisabled = Boolean((min && todayStr < min) || (max && todayStr > max))

  function isDisabled(day: string) {
    return Boolean((min && day < min) || (max && day > max))
  }

  function selectDay(day: string) {
    if (isDisabled(day)) return
    onChange(day)
    onClose()
  }

  function handleGridKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    const delta = offsets[e.key]
    if (delta === undefined) return
    e.preventDefault()
    const next = shift(focusedDay, delta)
    if (isDisabled(next)) return
    setFocusedDay(next)
    setViewYear(Number(next.slice(0, 4)))
    setViewMonth(Number(next.slice(5, 7)) - 1)
  }

  return (
    <>
      <div className="picker-nav">
        <button
          type="button"
          className="icon"
          aria-label="Previous month"
          disabled={!canPrevMonth}
          onClick={() => stepMonth(-1)}
        >
          <CaretLeft size={18} weight="bold" />
        </button>
        <strong className="picker-period">
          {MONTHS[viewMonth]} {viewYear}
        </strong>
        <button
          type="button"
          className="icon"
          aria-label="Next month"
          disabled={!canNextMonth}
          onClick={() => stepMonth(1)}
        >
          <CaretRight size={18} weight="bold" />
        </button>
      </div>

      <div className="picker-weekdays" aria-hidden>
        {days.map((d) => (
          <small key={d}>{d.slice(0, 3)}</small>
        ))}
      </div>

      <div
        className="picker-days"
        role="grid"
        aria-label={`${MONTHS[viewMonth]} ${viewYear}`}
        onKeyDown={handleGridKeyDown}
      >
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={`blank-${i}`} aria-hidden />
        ))}
        {monthDays.map((day) => {
          const dayDisabled = isDisabled(day)
          const selected = day === value
          const isToday = day === todayStr
          return (
            <button
              key={day}
              type="button"
              className={`picker-day${selected ? ' selected' : ''}${isToday ? ' today' : ''}`}
              disabled={dayDisabled}
              aria-label={`${dateLabel(day)}, ${day.slice(0, 4)}`}
              aria-selected={selected}
              aria-current={isToday ? 'date' : undefined}
              tabIndex={day === focusedDay || (selected && !focusedDay) ? 0 : -1}
              onClick={() => selectDay(day)}
            >
              {Number(day.slice(-2))}
            </button>
          )
        })}
      </div>

      <div className="picker-footer">
        <button type="button" disabled={todayDisabled} onClick={() => selectDay(todayStr)}>
          Today
        </button>
      </div>
    </>
  )
}

export function DateCalendarDialog({
  open,
  title = 'Choose date',
  value,
  onChange,
  onClose,
  triggerRef,
  min,
  max,
  today,
}: {
  open: boolean
  title?: string
  value: string
  onChange: (value: string) => void
  onClose: () => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
  min?: string
  max?: string
  today?: string
}) {
  return (
    <PickerDialog open={open} title={title} triggerRef={triggerRef} onClose={onClose}>
      {open && (
        <DateCalendarBody
          value={value}
          onChange={onChange}
          onClose={onClose}
          min={min}
          max={max}
          today={today}
        />
      )}
    </PickerDialog>
  )
}

export function DatePicker({
  label,
  value,
  onChange,
  min,
  max,
  disabled = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
}) {
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  return (
    <div className="picker-field">
      <label htmlFor={id}>{label}</label>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        className="picker-trigger"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen(true)
        }}
      >
        <span>{formatDateTrigger(value)}</span>
        <CalendarBlank size={18} weight="bold" aria-hidden />
      </button>

      <DateCalendarDialog
        open={open}
        title={label}
        value={value}
        onChange={onChange}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        min={min}
        max={max}
      />
    </div>
  )
}

export function TimePicker({
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  max,
  placeholder = 'Not set',
  triggerContent,
  triggerClassName,
  triggerAriaLabel,
  buttonRef,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  max?: string
  placeholder?: string
  triggerContent?: ReactNode
  triggerClassName?: string
  triggerAriaLabel?: string
  buttonRef?: React.RefObject<HTMLButtonElement | null>
}) {
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  const parseValue = (val: string) => {
    const match = val.match(/^([01]\d|2[0-3]):([0-5]\d)$/)
    const h24 = match ? Number(match[1]) : 9
    const minute = match ? Number(match[2]) : 0
    const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return { h12, minute, period }
  }

  const [draft, setDraft] = useState(() => parseValue(value))

  function openPicker() {
    if (disabled) return
    setDraft(parseValue(value))
    setOpen(true)
  }

  function to24Hour(h12: number, minute: number, period: 'AM' | 'PM'): string {
    let h24 = h12 % 12
    if (period === 'PM') h24 += 12
    return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  const candidate = to24Hour(draft.h12, draft.minute, draft.period)
  const exceedsMax = Boolean(max && candidate > max)

  function confirm() {
    if (exceedsMax) return
    onChange(candidate)
    setOpen(false)
  }

  function clear() {
    onChange('')
    setOpen(false)
  }

  const hasValue = /^([01]\d|2[0-3]):([0-5]\d)$/.test(value)

  return (
    <div className={triggerContent ? 'picker-field picker-field-custom' : 'picker-field'}>
      {triggerContent ? (
        <button
          ref={(el) => {
            triggerRef.current = el
            if (buttonRef) buttonRef.current = el
          }}
          type="button"
          className={triggerClassName}
          disabled={disabled}
          aria-label={triggerAriaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={openPicker}
        >
          {triggerContent}
        </button>
      ) : (
        <>
          <label htmlFor={id}>{label}</label>
          <div className="picker-trigger-row">
            <button
              id={id}
              ref={triggerRef}
              type="button"
              className="picker-trigger"
              disabled={disabled}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={openPicker}
            >
              <span className={hasValue ? undefined : 'picker-placeholder'}>
                {hasValue ? formatTimeDisplay(value) : placeholder}
              </span>
              <Clock size={18} weight="bold" aria-hidden />
            </button>
            {!required && hasValue && !disabled && (
              <button
                type="button"
                className="icon picker-clear"
                aria-label={`Clear ${label}`}
                onClick={() => onChange('')}
              >
                <X size={16} weight="bold" />
              </button>
            )}
          </div>
        </>
      )}

      <PickerDialog open={open} title={label} triggerRef={triggerRef} onClose={() => setOpen(false)}>
        <div className="time-preview">
          <strong>{formatTimeDisplay(candidate)}</strong>
          <div className="time-period" role="group" aria-label="AM or PM">
            {(['AM', 'PM'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={draft.period === p}
                onClick={() => setDraft((prev) => ({ ...prev, period: p }))}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="time-section">
          <small>Hour</small>
          <div className="time-hours" role="group" aria-label="Select hour">
            {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
              <button
                key={h}
                type="button"
                className="time-cell"
                aria-pressed={draft.h12 === h}
                onClick={() => setDraft((prev) => ({ ...prev, h12: h }))}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div className="time-section">
          <div className="row">
            <small>Minute</small>
            <div className="time-fine">
              <button
                type="button"
                className="icon"
                aria-label="Decrease minute"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, minute: (prev.minute + 59) % 60 }))
                }
              >
                -
              </button>
              <span aria-live="polite">{String(draft.minute).padStart(2, '0')}</span>
              <button
                type="button"
                className="icon"
                aria-label="Increase minute"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, minute: (prev.minute + 1) % 60 }))
                }
              >
                +
              </button>
            </div>
          </div>
          <div className="time-minutes" role="group" aria-label="Select minute">
            {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => (
              <button
                key={m}
                type="button"
                className="time-cell"
                aria-pressed={draft.minute === m}
                onClick={() => setDraft((prev) => ({ ...prev, minute: m }))}
              >
                {String(m).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>

        {exceedsMax && (
          <p role="alert">Time cannot be later than {formatTimeDisplay(max!)}.</p>
        )}

        <div className="picker-footer">
          {!required && (
            <button type="button" onClick={clear}>
              Clear
            </button>
          )}
          <button type="button" className="primary" disabled={exceedsMax} onClick={confirm}>
            Set time
          </button>
        </div>
      </PickerDialog>
    </div>
  )
}

export function MonthPicker({
  label,
  value,
  onChange,
  min,
  max,
  disabled = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
}) {
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const currentMonth = local().slice(0, 7)
  const initialYear = Number((value || currentMonth).slice(0, 4))
  const [viewYear, setViewYear] = useState(initialYear)

  function openPicker() {
    if (disabled) return
    setViewYear(Number((value || currentMonth).slice(0, 4)))
    setOpen(true)
  }

  return (
    <div className="picker-field">
      <label htmlFor={id}>{label}</label>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        className="picker-trigger"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openPicker}
      >
        <span>{formatMonthTrigger(value)}</span>
        <CalendarBlank size={18} weight="bold" aria-hidden />
      </button>

      <PickerDialog open={open} title={label} triggerRef={triggerRef} onClose={() => setOpen(false)}>
        <div className="picker-nav">
          <button
            type="button"
            className="icon"
            aria-label="Previous year"
            disabled={Boolean(min && viewYear <= Number(min.slice(0, 4)))}
            onClick={() => setViewYear((y) => y - 1)}
          >
            <CaretLeft size={18} weight="bold" />
          </button>
          <strong className="picker-period">{viewYear}</strong>
          <button
            type="button"
            className="icon"
            aria-label="Next year"
            disabled={Boolean(max && viewYear >= Number(max.slice(0, 4)))}
            onClick={() => setViewYear((y) => y + 1)}
          >
            <CaretRight size={18} weight="bold" />
          </button>
        </div>

        <div className="picker-months" role="grid" aria-label={`Months in ${viewYear}`}>
          {MONTHS.map((name, idx) => {
            const ym = `${viewYear}-${String(idx + 1).padStart(2, '0')}`
            const isDisabled = Boolean((min && ym < min) || (max && ym > max))
            const selected = ym === value
            const isCurrent = ym === currentMonth
            return (
              <button
                key={ym}
                type="button"
                className={`picker-month${selected ? ' selected' : ''}${isCurrent ? ' today' : ''}`}
                disabled={isDisabled}
                aria-selected={selected}
                onClick={() => {
                  onChange(ym)
                  setOpen(false)
                }}
              >
                {name.slice(0, 3)}
              </button>
            )
          })}
        </div>
      </PickerDialog>
    </div>
  )
}
