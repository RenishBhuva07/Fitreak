import type { FormEventHandler, ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from '@phosphor-icons/react'

export interface FormPageProps {
  title: string
  backTo: string
  introTitle?: string
  introDescription?: string
  children: ReactNode
}

export function FormPage({
  title,
  backTo,
  introTitle,
  introDescription,
  children,
}: FormPageProps) {
  return (
    <div className="form-page">
      <header className="form-page-header">
        <Link className="icon" aria-label="Back" to={backTo}>
          <ArrowLeft size={20} weight="bold" />
        </Link>
        <h1>{title}</h1>
      </header>

      {(introTitle || introDescription) && (
        <div className="form-page-intro">
          {introTitle && <p className="form-page-intro-title">{introTitle}</p>}
          {introDescription && <p className="form-page-intro-copy">{introDescription}</p>}
        </div>
      )}

      {children}
    </div>
  )
}

export interface FormContainerProps {
  dirty?: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  children: ReactNode
}

export function FormContainer({ dirty = false, onSubmit, children }: FormContainerProps) {
  return (
    <form
      className="form-stack"
      data-dirty={dirty ? 'true' : undefined}
      onSubmit={onSubmit}
      noValidate
    >
      {children}
    </form>
  )
}

export interface FormSectionProps {
  title?: string
  description?: string
  divider?: boolean
  children: ReactNode
}

export function FormSection({
  title,
  description,
  divider = false,
  children,
}: FormSectionProps) {
  return (
    <section className={`form-section${divider ? ' has-divider' : ''}`}>
      {(title || description) && (
        <div className="form-section-head">
          {title && <h2 className="form-section-title">{title}</h2>}
          {description && <p className="form-section-description">{description}</p>}
        </div>
      )}
      {children}
    </section>
  )
}

export function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  )
}

export function FormActions({
  primaryLabel,
  submittingLabel = 'Saving…',
  busy = false,
  cancelTo,
  cancelLabel = 'Cancel',
}: {
  primaryLabel: string
  submittingLabel?: string
  busy?: boolean
  cancelTo?: string
  cancelLabel?: string
}) {
  return (
    <div className="form-actions">
      <button type="submit" className="primary form-submit" disabled={busy}>
        {busy ? submittingLabel : primaryLabel}
      </button>
      {cancelTo && (
        <Link className="form-cancel" to={cancelTo}>
          {cancelLabel}
        </Link>
      )}
    </div>
  )
}
