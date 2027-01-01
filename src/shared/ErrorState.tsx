import { useId, type ReactNode } from 'react'
import { ArrowClockwise } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { ErrorKind } from './errorClassification'

export interface ErrorStateProps {
  kind?: ErrorKind
  title?: string
  description?: string
  primaryLabel?: string
  onPrimaryAction?: () => void
  primaryTo?: string
  secondaryLabel?: string
  onSecondaryAction?: () => void
  secondaryTo?: string
  retrying?: boolean
  statusMessage?: string
  actions?: ReactNode
}

const ERROR_COPY: Record<
  ErrorKind,
  { title: string; description: string; primaryLabel: string }
> = {
  'chunk-load': {
    title: 'A little out of sync.',
    description: "This screen couldn't load correctly. Give Fitreak a fresh start.",
    primaryLabel: 'Reload Fitreak',
  },
  unexpected: {
    title: 'Even Fitreak needs a moment.',
    description: 'Something interrupted your session. Give us another shot.',
    primaryLabel: 'Try again',
  },
  offline: {
    title: "You're off the grid.",
    description: 'Reconnect to the internet to get back on track.',
    primaryLabel: 'Try again',
  },
  request: {
    title: "Let's give that another shot.",
    description: "We couldn't load your account data right now.",
    primaryLabel: 'Try again',
  },
  'session-expired': {
    title: 'Welcome back.',
    description: 'Sign in again to continue your journey.',
    primaryLabel: 'Sign in',
  },
  'not-found': {
    title: 'A little off track.',
    description: "We couldn't find the page you were looking for.",
    primaryLabel: 'Back to Today',
  },
}

function RecoveryIllustration() {
  return (
    <div className="error-state-illustration" aria-hidden="true">
      <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Soft primary-colored background geometry */}
        <circle cx="80" cy="56" r="42" className="error-illu-halo" />
        {/* Subtle ground rule */}
        <line x1="24" y1="88" x2="136" y2="88" className="error-illu-ground" strokeWidth="2" strokeLinecap="round" />
        {/* Minimal tilted dumbbell with integrated pause symbol */}
        <g className="error-illu-dumbbell" transform="rotate(-10 80 56)">
          {/* Bar */}
          <rect x="46" y="51" width="68" height="10" rx="5" className="error-illu-bar" />
          {/* Left plates */}
          <rect x="34" y="34" width="14" height="44" rx="6" className="error-illu-plate" />
          <rect x="48" y="40" width="8" height="32" rx="4" className="error-illu-plate-inner" />
          {/* Right plates */}
          <rect x="112" y="34" width="14" height="44" rx="6" className="error-illu-plate" />
          <rect x="104" y="40" width="8" height="32" rx="4" className="error-illu-plate-inner" />
          {/* Center pause collar */}
          <rect x="67" y="43" width="26" height="26" rx="8" className="error-illu-collar" />
          <rect x="74.5" y="49.5" width="3.5" height="13" rx="1.75" className="error-illu-pause" />
          <rect x="82" y="49.5" width="3.5" height="13" rx="1.75" className="error-illu-pause" />
        </g>
      </svg>
    </div>
  )
}

export function ErrorState({
  kind = 'unexpected',
  title,
  description,
  primaryLabel,
  onPrimaryAction,
  primaryTo,
  secondaryLabel,
  onSecondaryAction,
  secondaryTo,
  retrying = false,
  statusMessage,
  actions,
}: ErrorStateProps) {
  const headingId = useId()
  const copy = ERROR_COPY[kind]
  const resolvedTitle = title ?? copy.title
  const resolvedDescription = description ?? copy.description
  const resolvedPrimary = primaryLabel ?? copy.primaryLabel
  const primaryLower = resolvedPrimary.toLowerCase()
  const showRefreshIcon =
    kind === 'chunk-load' ||
    primaryLower === 'try again' ||
    primaryLower === 'reload fitreak' ||
    primaryLower === 'reload app'

  return (
    <section className="error-state" aria-labelledby={headingId}>
      <RecoveryIllustration />

      <h1 id={headingId} className="error-state-title">
        {resolvedTitle}
      </h1>
      <p className="error-state-description">{resolvedDescription}</p>

      <div className="error-state-actions">
        {primaryTo ? (
          <Link className="button primary error-state-primary" to={primaryTo}>
            {resolvedPrimary}
          </Link>
        ) : (
          onPrimaryAction && (
            <button
              type="button"
              className="primary error-state-primary"
              disabled={retrying}
              aria-busy={retrying || undefined}
              onClick={onPrimaryAction}
            >
              {showRefreshIcon && (
                <ArrowClockwise
                  size={18}
                  weight="bold"
                  className={retrying ? 'error-state-spin' : undefined}
                  aria-hidden="true"
                />
              )}
              <span>{retrying ? 'Trying again…' : resolvedPrimary}</span>
            </button>
          )
        )}

        {secondaryLabel &&
          (secondaryTo ? (
            <Link className="error-state-secondary" to={secondaryTo}>
              {secondaryLabel}
            </Link>
          ) : (
            onSecondaryAction && (
              <button
                type="button"
                className="error-state-secondary"
                disabled={retrying}
                onClick={onSecondaryAction}
              >
                {secondaryLabel}
              </button>
            )
          ))}

        {actions}
      </div>

      {statusMessage && (
        <p className="error-state-status" role="status">
          {statusMessage}
        </p>
      )}
    </section>
  )
}
