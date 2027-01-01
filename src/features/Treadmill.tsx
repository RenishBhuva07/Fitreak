import { useEffect, useRef, useState } from 'react'
import { Calendar, Camera, Flame, Image as ImageIcon, Timer, X } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Button, Header, Num, DateNavigator } from '../shared/ui'
import { Chart } from '../shared/Chart'
import { week, sum, on } from '../shared/model'
import { recognize } from '../services/recognition'

type DraftFields = Record<'minutes' | 'kcal' | 'distance', string>
const EMPTY_DRAFT: DraftFields = { minutes: '', kcal: '', distance: '' }

export default function Treadmill() {
  const { today, data, save } = useFit(),
    [selected, date] = useState<string>(),
    [draft, setDraft] = useState<DraftFields>(EMPTY_DRAFT),
    [status, message] = useState(''),
    [reading, lock] = useState(false),
    [menuOpen, setMenuOpen] = useState(false),
    controller = useRef<AbortController | null>(null),
    cameraInputRef = useRef<HTMLInputElement>(null),
    fileInputRef = useRef<HTMLInputElement>(null),
    fabWrapRef = useRef<HTMLDivElement>(null),
    fabBtnRef = useRef<HTMLButtonElement>(null)

  const day = selected ?? today
  const dayLogs = on(data.treadmill, day)
  const dayMinutes = sum(dayLogs, (x) => x.minutes)
  const dayKcal = sum(dayLogs, (x) => x.kcal)
  const dayDistance = sum(dayLogs, (x) => x.distance ?? 0)
  useEffect(() => () => controller.current?.abort(), [])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (fabWrapRef.current && !fabWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setMenuOpen(false)
        fabBtnRef.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  async function read(file?: File) {
    if (!file) return
    setMenuOpen(false)
    const c = new AbortController()
    controller.current = c
    lock(true)
    message('Reading locally…')
    const timeout = setTimeout(() => c.abort(), 45000)
    try {
      const result = await Promise.race([
        recognize(file, c.signal),
        new Promise<never>((_, reject) =>
          c.signal.addEventListener('abort', () => reject(Error())),
        ),
      ])
      setDraft((prev) => ({
        minutes: result.minutes != null ? String(result.minutes) : prev.minutes,
        kcal: result.kcal != null ? String(result.kcal) : prev.kcal,
        distance: result.distance != null ? String(result.distance) : prev.distance,
      }))
      message(
        result.candidates
          ? 'Check units and values before saving. Detected numbers · ' + result.candidates
          : 'No clear numbers. Enter manually.',
      )
    } catch {
      message('Couldn’t read the photo. Try another or enter manually.')
    } finally {
      clearTimeout(timeout)
      lock(false)
    }
  }

  return (
    <>
      <Header title="Treadmill" />
      <DateNavigator value={day} onChange={date} today={today} max={today} />
      <div className="wide treadmill-page">
        <section>
          <section className="hero" aria-label="Daily performance summary">
            <small>Daily performance</small>
            <div className="score">
              {dayMinutes} <small>min</small>
            </div>
            <p>
              {dayLogs.length > 0
                ? `${dayKcal} kcal${dayDistance > 0 ? ` · ${dayDistance} km` : ''} · ${dayLogs.length} ${dayLogs.length === 1 ? 'session' : 'sessions'}`
                : 'No treadmill sessions logged for this day.'}
            </p>
          </section>
          {status && <p role="status">{status}</p>}
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const optional = (k: keyof DraftFields) => (draft[k] ? Number(draft[k]) : null)
              if (
                await save('treadmill', {
                  day,
                  minutes: Number(draft.minutes),
                  kcal: Number(draft.kcal),
                  distance: optional('distance'),
                })
              ) {
                setDraft(EMPTY_DRAFT)
                message('')
              }
            }}
          >
            {(['minutes', 'kcal', 'distance'] as const).map((k, i) => (
              <Num
                key={k}
                name={k}
                label={['Duration (minutes)', 'Burned (kcal)', 'Distance (km)'][i]}
                required={i < 2}
                min={i === 0 ? 0.01 : 0}
                value={draft[k]}
                onChange={(e) => setDraft((prev) => ({ ...prev, [k]: e.target.value }))}
              />
            ))}
            <Button disabled={reading} className="primary">
              Confirm and save
            </Button>
          </form>
        </section>
        <section>
          {(() => {
            const weekDays = week(day)
            const hasWeekData = data.treadmill.some((x) => weekDays.includes(x.day))
            const weekLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
            const charts = [
              {
                key: 'minutes' as const,
                title: 'Duration',
                unit: 'min',
                icon: <Timer size={20} weight="duotone" />,
              },
              {
                key: 'kcal' as const,
                title: 'Calories burned',
                unit: 'kcal',
                icon: <Flame size={20} weight="duotone" />,
              },
              {
                key: 'sessions' as const,
                title: 'Training frequency',
                unit: 'sessions',
                icon: <Calendar size={20} weight="duotone" />,
              },
            ]
            return (
              <>
                {charts.map(({ key, title, unit, icon }) => (
                  <Chart
                    key={key}
                    title={title}
                    unit={unit}
                    icon={icon}
                    aggregation="total"
                    emptyPeriodLabel="Last 7 days"
                    emptyLabels={weekLabels}
                    points={
                      hasWeekData
                        ? weekDays
                            .filter((x) => x <= today)
                            .map((d) => [
                              d,
                              sum(on(data.treadmill, d), (x) => (key === 'sessions' ? 1 : x[key])),
                            ])
                        : []
                    }
                  />
                ))}
              </>
            )
          })()}
        </section>
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={reading}
        className="sr-only"
        tabIndex={-1}
        aria-label="Scan Treadmill"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        disabled={reading}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a photo"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <div ref={fabWrapRef} className="treadmill-fab-wrap">
        {menuOpen && (
          <div className="treadmill-fab-menu" role="menu" aria-label="Treadmill photo options">
            <button
              type="button"
              role="menuitem"
              disabled={reading}
              onClick={() => {
                setMenuOpen(false)
                cameraInputRef.current?.click()
              }}
            >
              <Camera size={18} weight="bold" aria-hidden />
              <span>Scan Treadmill</span>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={reading}
              onClick={() => {
                setMenuOpen(false)
                fileInputRef.current?.click()
              }}
            >
              <ImageIcon size={18} weight="bold" aria-hidden />
              <span>Choose a Photo</span>
            </button>
          </div>
        )}
        <button
          ref={fabBtnRef}
          type="button"
          className="treadmill-fab"
          disabled={reading}
          aria-label={menuOpen ? 'Close treadmill scanner options' : 'Scan or choose treadmill photo'}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={24} weight="bold" aria-hidden /> : <Camera size={24} weight="bold" aria-hidden />}
        </button>
      </div>
    </>
  )
}
