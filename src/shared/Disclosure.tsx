import { useId, useState, type ReactNode } from 'react'
import { CaretDown } from '@phosphor-icons/react'

export type DisclosureVariant = 'default' | 'panel' | 'row' | 'subtle'

export function Disclosure({
  title,
  icon,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  variant = 'default',
  className = '',
  children,
}: {
  title: ReactNode
  icon?: ReactNode
  badge?: ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  variant?: DisclosureVariant
  className?: string
  children: ReactNode
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen
  const panelId = useId()
  const triggerId = useId()

  function toggle() {
    const next = !isOpen
    if (!isControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  return (
    <div
      className={`disclosure disclosure-${variant}${isOpen ? ' open' : ''}${className ? ` ${className}` : ''}`}
    >
      <button
        id={triggerId}
        type="button"
        className="disclosure-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
      >
        {icon && (
          <span className="disclosure-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="disclosure-title">{title}</span>
        {badge != null && <span className="disclosure-badge">{badge}</span>}
        <CaretDown size={16} weight="bold" className="disclosure-chevron" aria-hidden="true" />
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className="disclosure-body"
        aria-hidden={!isOpen}
      >
        <div className="disclosure-inner" inert={!isOpen || undefined}>
          {children}
        </div>
      </div>
    </div>
  )
}
