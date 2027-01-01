import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { NotePencil } from '@phosphor-icons/react'

export interface ConfirmationDialogProps {
  open: boolean
  title: string
  description: string
  icon?: ReactNode
  primaryLabel: string
  secondaryLabel: string
  destructive?: boolean
  busy?: boolean
  onPrimary: () => void
  onSecondary: () => void
}

export function ConfirmationDialog({
  open,
  title,
  description,
  icon,
  primaryLabel,
  secondaryLabel,
  destructive = false,
  busy = false,
  onPrimary,
  onSecondary,
}: ConfirmationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const primaryBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        dialog.showModal()
        primaryBtnRef.current?.focus({ preventScroll: true })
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
      className="confirm-dialog"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onPrimary()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !busy) {
          onPrimary()
        }
      }}
    >
      <div className="confirm-dialog-surface">
        <div className="confirm-dialog-icon" aria-hidden="true">
          {icon ?? <NotePencil size={24} weight="duotone" />}
        </div>

        <h2 id={titleId} className="confirm-dialog-title">
          {title}
        </h2>
        <p id={descId} className="confirm-dialog-body">
          {description}
        </p>

        <div className="confirm-dialog-actions">
          <button
            ref={primaryBtnRef}
            type="button"
            className="primary confirm-dialog-primary"
            disabled={busy}
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            className={`confirm-dialog-secondary${destructive ? ' is-destructive' : ''}`}
            disabled={busy}
            onClick={onSecondary}
          >
            {secondaryLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function UnsavedChangesDialog({
  open,
  onKeepEditing,
  onDiscard,
}: {
  open: boolean
  onKeepEditing: () => void
  onDiscard: () => void
}) {
  return (
    <ConfirmationDialog
      open={open}
      title="Leaving so soon?"
      description="You have unsaved changes. Keep editing or discard them and leave this screen."
      icon={<NotePencil size={24} weight="duotone" />}
      primaryLabel="Keep editing"
      secondaryLabel="Discard changes"
      destructive
      onPrimary={onKeepEditing}
      onSecondary={onDiscard}
    />
  )
}
