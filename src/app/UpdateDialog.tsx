import { useId, useLayoutEffect, useRef } from 'react'
import { ArrowUpRight, CircleNotch, X } from '@phosphor-icons/react'

export interface UpdateDialogProps {
  open: boolean
  applying: boolean
  error?: string
  onApply: () => void
  onDismiss: () => void
}

function UpdateIllustration() {
  return (
    <div className="update-illustration" aria-hidden="true">
      <svg viewBox="0 0 180 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Soft concentric primary-colored glow */}
        <circle cx="90" cy="70" r="46" className="update-glow-outer" />
        <circle cx="90" cy="70" r="34" className="update-glow-inner" />

        {/* Dashed circular orbital ring */}
        <circle
          cx="90"
          cy="70"
          r="38"
          className="update-ring-dashed"
          strokeWidth="1"
          strokeDasharray="2.5 5"
        />

        {/* Tilted elliptical orbital path with orbiting particles */}
        <g className="update-orbit-group">
          <ellipse
            cx="90"
            cy="70"
            rx="56"
            ry="20"
            transform="rotate(-24 90 70)"
            className="update-orbit-path"
            strokeWidth="1"
          />
          <circle cx="42" cy="80" r="2.6" className="update-particle" />
          <circle cx="139" cy="60" r="2.6" className="update-particle" />
        </g>

        {/* Central Fitreak badge preserving exact BrandMark geometry */}
        <g className="update-logo-float">
          <rect x="65" y="45" width="50" height="50" rx="14" className="update-logo-badge" />
          <g transform="translate(75.6 57.2) scale(0.8)">
            <path
              className="update-logo-mark"
              d="M1 29 11 3H35L32 10H17L10 29ZM15 29 21 14H30L27 21H24L21 29Z"
            />
          </g>
        </g>

        {/* Minimal geometric 4-point sparkles */}
        <path
          d="M44 30v10M39 35h10"
          className="update-sparkle update-sparkle-1"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M134 35v9M129.5 39.5h9"
          className="update-sparkle update-sparkle-2"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M52 103v8M48 107h8"
          className="update-sparkle update-sparkle-3"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M130 101v10M125 106h10"
          className="update-sparkle update-sparkle-4"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

export function UpdateDialog({
  open,
  applying,
  error,
  onApply,
  onDismiss,
}: UpdateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()
  const actionDescId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus({ preventScroll: true })
      }
      previousFocusRef.current = null
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={dialogRef}
      className="update-dialog"
      data-update-dialog=""
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        if (applying) {
          e.preventDefault()
          return
        }
        e.preventDefault()
        onDismiss()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !applying) {
          onDismiss()
        }
      }}
    >
      <div className="update-dialog-surface">
        <button
          type="button"
          className="icon update-close"
          aria-label="Close update dialog"
          disabled={applying}
          onClick={onDismiss}
        >
          <X size={18} weight="bold" />
        </button>

        <UpdateIllustration />

        <p className="update-eyebrow">THE NEXT EVOLUTION</p>
        <h2 id={titleId} className="update-title">
          New Fitreak is waiting for you.
        </h2>
        <p id={descId} className="update-body">
          A little better. A little stronger. Ready when you are.
        </p>

        {error && (
          <p className="update-error" role="alert">
            {error}
          </p>
        )}

        <div className="update-actions">
          <button
            type="button"
            className="primary update-cta"
            disabled={applying}
            aria-busy={applying}
            aria-describedby={actionDescId}
            onClick={onApply}
          >
            {applying ? (
              <>
                <CircleNotch size={18} weight="bold" className="update-spinner" aria-hidden="true" />
                <span>Updating…</span>
              </>
            ) : (
              <>
                <span>Say Hello!</span>
                <ArrowUpRight size={17} weight="bold" aria-hidden="true" />
              </>
            )}
          </button>
          <span id={actionDescId} className="sr-only">
            Installs the available Fitreak update and reloads the application.
          </span>

          <button
            type="button"
            className="update-dismiss"
            disabled={applying}
            onClick={onDismiss}
          >
            Maybe later
          </button>
        </div>
      </div>
    </dialog>
  )
}
