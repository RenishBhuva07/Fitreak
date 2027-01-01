import {
  useId,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Eye, EyeSlash, X } from '@phosphor-icons/react'
import { LayoutGroup, motion } from 'motion/react'
import { useFit } from '../app/context'
import { percent } from './model'
import { DatePicker } from './Pickers'
type Kids = { children: ReactNode }
export function BrandMark({ width = 36, height = 32 }: { width?: number; height?: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 36 32" aria-hidden="true">
      <path
        fill="currentColor"
        d="M1 29 11 3H35L32 10H17L10 29ZM15 29 21 14H30L27 21H24L21 29Z"
      />
    </svg>
  )
}
export function Brand() {
  return (
    <div className="brand">
      <BrandMark />
      Fitreak
    </div>
  )
}
export { Skeleton, RouteSkeleton, AuthSkeleton } from './Skeleton'
export { DatePicker, TimePicker, MonthPicker } from './Pickers'
export { DateNavigator, type DateNavigatorProps } from './DateNavigator'
export { Select, type SelectOption } from './Select'
export { Disclosure, type DisclosureVariant } from './Disclosure'
export { StreakIcon, type StreakIconProps } from './StreakIcon'
export {
  EmptyState,
  EmptyMetric,
  ComparisonUnavailable,
  EmptyChart,
  type EmptyStateProps,
  type EmptyMetricProps,
  type ComparisonUnavailableProps,
  type EmptyChartProps,
} from './EmptyState'
export {
  ProfileAvatar,
  type ProfileAvatarProps,
  type ProfileAvatarVariant,
} from './ProfileAvatar'
export function State({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  )
}
export function Header({
  title,
  to = '/today',
  children,
}: {
  title: string
  to?: string | null
  children?: ReactNode
}) {
  return (
    <header>
      {to !== null && (
        <Link className="icon" aria-label="Back" to={to}>
          <ArrowLeft size={20} weight="bold" />
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </header>
  )
}
export function Button(props: ComponentProps<'button'>) {
  const { busy } = useFit()
  return <button {...props} disabled={busy || props.disabled} />
}
export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label>
      {label}
      <input
        type="text"
        required
        autoComplete="off"
        name={label}
        maxLength={80}
        pattern=".*\S.*"
        {...props}
      />
    </label>
  )
}
export function PasswordField({
  label,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: string }) {
  const [visible, setVisible] = useState(false)
  const id = `pw-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <div className="stack" style={{ gap: '7px' }}>
      <label htmlFor={id}>{label}</label>
      <div className="password-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          name={label}
          maxLength={128}
          {...props}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? 'Hide characters' : 'Show characters'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeSlash size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  )
}
export function Num(props: ComponentProps<typeof Field>) {
  return (
    <Field
      type="number"
      inputMode="decimal"
      pattern={undefined}
      min={0.01}
      max={999999}
      step="0.01"
      {...props}
    />
  )
}
export function Switch({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="row">
      {label}
      <input type="checkbox" role="switch" {...props} />
    </label>
  )
}
export function Tabs({
  options,
  value,
  change,
  id,
}: {
  options: string[]
  value: number
  change: (n: number) => void
  id?: string
}) {
  const groupId = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const reduce =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let next = -1
    if (e.key === 'ArrowRight') next = (i + 1) % options.length
    else if (e.key === 'ArrowLeft') next = (i - 1 + options.length) % options.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = options.length - 1
    if (next === -1) return
    e.preventDefault()
    change(next)
    tabRefs.current[next]?.focus()
  }
  return (
    <LayoutGroup id={groupId}>
      <div className="tabs" role="tablist">
        {options.map((x, i) => {
          const active = i === value
          return (
            <button
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              type="button"
              role="tab"
              id={id ? `${id}-tab-${i}` : undefined}
              aria-controls={id ? `${id}-panel-${i}` : undefined}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              className={active ? 'tab-btn active' : 'tab-btn'}
              key={x}
              onClick={() => change(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="tab-indicator"
                  transition={
                    reduce ? { duration: 0 } : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
                  }
                />
              )}
              <span className="tab-label">{x}</span>
            </button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}
export function DateSelect({ value, change }: { value: string; change: (d: string) => void }) {
  return <DatePicker label="Date" max={useFit().today} value={value} onChange={change} />
}
export function Metric({ value, unit }: { value: number; unit?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const start = Number(el.textContent),
      time = performance.now()
    let id = 0
    function draw(t: number) {
      const f = Math.min(1, Math.max(0, (t - time) / 240))
      el!.textContent = String(f === 1 ? value : Math.round(start + (value - start) * f))
      if (f < 1) id = requestAnimationFrame(draw)
    }
    if (document.documentElement.dataset.reduce === 'true' || start === value)
      el.textContent = String(value)
    else id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [value])
  const [initial] = useState(value)
  return (
    <div
      className="metric"
      style={{ fontSize: 'clamp(32px,' + Math.min(22, 115 / String(value).length) + 'vw,96px)' }}
    >
      <span ref={ref}>{initial}</span> <small>{unit}</small>
    </div>
  )
}
export function Bar({ value, total }: { value: number; total: number }) {
  return (
    <div
      className="bar"
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={Math.min(100, percent(value, total))}
    >
      <i style={{ transform: 'scaleX(' + Math.min(1, total ? value / total : 0) + ')' }} />
    </div>
  )
}
export function Ring({ value, total, children }: { value: number; total: number } & Kids) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" aria-hidden>
        {[0, 1].map((i) => (
          <circle
            key={i}
            r="43"
            cx="50"
            cy="50"
            pathLength="100"
            fill="none"
            stroke={i ? 'currentColor' : 'var(--muted)'}
            strokeWidth="9"
            opacity={i ? 1 : 0.2}
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={i ? 100 - Math.min(100, percent(value, total)) : 0}
          />
        ))}
      </svg>
      <b>{children}</b>
    </div>
  )
}
export function Sheet({ title, close, children }: { title: string; close: () => void } & Kids) {
  const { failure } = useFit()
  const ref = useRef<HTMLDialogElement>(null),
    y = useRef(0)
  useLayoutEffect(() => {
    const el = ref.current!,
      trigger = document.activeElement
    const sync = () => {
      if (navigator.onLine) {
        if (!el.open) el.showModal()
      } else el.close()
    }
    sync()
    window.addEventListener('offline', sync)
    window.addEventListener('online', sync)
    return () => {
      window.removeEventListener('offline', sync)
      window.removeEventListener('online', sync)
      el.close()
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <header
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            y.current = e.clientY
            if (e.target === e.currentTarget) e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              ref.current!.style.translate = '0 ' + Math.max(0, e.clientY - y.current) + 'px'
          }}
          onPointerCancel={() => (ref.current!.style.translate = '')}
          onPointerUp={(e) => {
            ref.current!.style.translate = ''
            if (e.clientY - y.current > 90) close()
          }}
        >
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </header>
        {failure && <p role="alert">{failure}</p>}
        {children}
      </section>
    </dialog>
  )
}
export function Confirm({
  label,
  act,
  className,
  icon,
}: {
  label: string
  act: () => void
  className?: string
  icon?: ReactNode
}) {
  const [open, set] = useState(false)
  return (
    <>
      <Button type="button" className={className} onClick={() => set(true)}>
        {icon}
        {label}
      </Button>
      {open && (
        <Sheet title={label + '?'} close={() => set(false)}>
          <Button
            className={className}
            onClick={() => {
              set(false)
              act()
            }}
          >
            Confirm
          </Button>
        </Sheet>
      )}
    </>
  )
}
