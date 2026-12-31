import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { CaretDown, Check, MagnifyingGlass, X } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export interface SelectOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

function useIsMobile(breakpoint = 768): boolean {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false,
  )
  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < breakpoint)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [breakpoint])
  return mobile
}

export function Select({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  disabled = false,
  searchable = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  searchable?: boolean
}) {
  const triggerId = useId()
  const labelId = useId()
  const listboxId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [placement, setPlacement] = useState<{ up: boolean; maxHeight: number }>({
    up: false,
    maxHeight: 260,
  })
  const [sheetMaxHeight, setSheetMaxHeight] = useState<number | undefined>(undefined)
  const [activeIndex, setActiveIndex] = useState(-1)

  const isMobile = useIsMobile(768)
  const useBottomSheet = isMobile && (searchable || options.length > 6)
  const osReduced = useReducedMotion()
  const reduced =
    Boolean(osReduced) ||
    (typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true')

  const selected = options.find((o) => o.value === value)
  const filtered =
    searchable && query.trim()
      ? options.filter((o) => {
          const q = query.trim().toLowerCase()
          return (
            o.label.toLowerCase().includes(q) ||
            (o.description?.toLowerCase().includes(q) ?? false)
          )
        })
      : options

  const updateViewportMetrics = useCallback(() => {
    const vv = window.visualViewport
    const vh = vv?.height ?? window.innerHeight
    if (useBottomSheet) {
      setSheetMaxHeight(Math.max(220, Math.floor(vh * 0.78)))
      return
    }
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const spaceBelow = vh - rect.bottom - 14
    const spaceAbove = rect.top - 14
    const up = spaceBelow < 220 && spaceAbove > spaceBelow
    const available = up ? spaceAbove : spaceBelow
    const searchAllowance = searchable ? 52 : 0
    const maxHeight = Math.max(140, Math.min(280, Math.floor(available - searchAllowance - 20)))
    setPlacement({ up, maxHeight })
  }, [searchable, useBottomSheet])

  useEffect(() => {
    if (!open) return
    const onScrollOrResize = () => updateViewportMetrics()
    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    const vv = window.visualViewport
    vv?.addEventListener('resize', onScrollOrResize)
    vv?.addEventListener('scroll', onScrollOrResize)
    return () => {
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
      vv?.removeEventListener('resize', onScrollOrResize)
      vv?.removeEventListener('scroll', onScrollOrResize)
    }
  }, [open, updateViewportMetrics])

  function closeDropdown(restoreFocus = false) {
    setOpen(false)
    setQuery('')
    if (restoreFocus) {
      requestAnimationFrame(() => {
        const active = document.activeElement
        if (
          !active ||
          active === document.body ||
          wrapRef.current?.contains(active) ||
          menuRef.current?.contains(active)
        ) {
          triggerRef.current?.focus({ preventScroll: true })
        }
      })
    }
  }

  function openDropdown() {
    if (disabled) return
    updateViewportMetrics()
    const idx = options.findIndex((o) => o.value === value && !o.disabled)
    setActiveIndex(idx >= 0 ? idx : options.findIndex((o) => !o.disabled))
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() => {
      if (searchable) searchRef.current?.focus({ preventScroll: true })
      const selectedIdx = filtered.findIndex((o) => o.value === value)
      const targetIdx = selectedIdx >= 0 ? selectedIdx : activeIndex
      if (targetIdx >= 0) {
        const el = listRef.current?.children[targetIdx] as HTMLElement | undefined
        el?.scrollIntoView?.({ block: 'nearest' })
      }
    })
    return () => cancelAnimationFrame(id)
    // Only run on open transition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        closeDropdown(false)
      }
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeDropdown(true)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function moveActive(step: 1 | -1) {
    if (!filtered.length) return
    let idx = activeIndex
    for (let i = 0; i < filtered.length; i++) {
      idx = (idx + step + filtered.length) % filtered.length
      if (!filtered[idx].disabled) {
        setActiveIndex(idx)
        const el = listRef.current?.children[idx] as HTMLElement | undefined
        el?.scrollIntoView?.({ block: 'nearest' })
        return
      }
    }
  }

  function selectOption(opt: SelectOption) {
    if (opt.disabled) return
    onChange(opt.value)
    closeDropdown(true)
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openDropdown()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveActive(1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveActive(-1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      const first = filtered.findIndex((o) => !o.disabled)
      if (first >= 0) {
        setActiveIndex(first)
        const el = listRef.current?.children[first] as HTMLElement | undefined
        el?.scrollIntoView?.({ block: 'nearest' })
      }
    } else if (e.key === 'End') {
      e.preventDefault()
      for (let i = filtered.length - 1; i >= 0; i--) {
        if (!filtered[i].disabled) {
          setActiveIndex(i)
          const el = listRef.current?.children[i] as HTMLElement | undefined
          el?.scrollIntoView?.({ block: 'nearest' })
          break
        }
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const opt = filtered[activeIndex]
      if (opt) selectOption(opt)
    } else if (e.key === ' ' && !searchable) {
      e.preventDefault()
      const opt = filtered[activeIndex]
      if (opt) selectOption(opt)
    } else if (e.key === 'Tab') {
      closeDropdown(false)
    }
  }

  const activeOptionId =
    activeIndex >= 0 && filtered[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined

  const menuContent = (
    <>
      {searchable && (
        <div className="select-search">
          <MagnifyingGlass size={16} className="select-search-icon" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            placeholder="Filter options…"
            aria-label={`Filter ${label}`}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
          />
        </div>
      )}
      <div
        ref={listRef}
        id={listboxId}
        role="listbox"
        aria-labelledby={labelId}
        className="select-list"
        style={!useBottomSheet ? { maxHeight: placement.maxHeight } : undefined}
      >
        {filtered.length === 0 ? (
          <div className="select-empty">No matching options</div>
        ) : (
          filtered.map((opt, idx) => {
            const isSelected = opt.value === value
            const isActive = idx === activeIndex
            return (
              <button
                key={opt.value}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                className={`select-option${isSelected ? ' selected' : ''}${isActive ? ' active' : ''}`}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx)
                }}
                onClick={() => selectOption(opt)}
              >
                <span className="select-option-label">
                  <strong>{opt.label}</strong>
                  {opt.description && <small> · {opt.description}</small>}
                </span>
                {isSelected && (
                  <Check size={16} weight="bold" className="select-option-check" aria-hidden="true" />
                )}
              </button>
            )
          })
        )}
      </div>
    </>
  )

  return (
    <div className="select-field" ref={wrapRef} onKeyDown={handleKeyDown}>
      <label id={labelId} htmlFor={triggerId}>
        {label}
      </label>
      <button
        id={triggerId}
        ref={triggerRef}
        type="button"
        role="combobox"
        className={`select-trigger${open ? ' open' : ''}`}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={open ? activeOptionId : undefined}
        onClick={() => {
          if (disabled) return
          if (open) closeDropdown(false)
          else openDropdown()
        }}
      >
        <span className={selected ? 'select-value' : 'select-placeholder'}>
          {selected ? (
            <>
              {selected.label}
              {selected.description ? ` · ${selected.description}` : ''}
            </>
          ) : (
            placeholder
          )}
        </span>
        <CaretDown size={16} weight="bold" className="select-chevron" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open &&
          (useBottomSheet ? (
            <motion.div
              ref={menuRef}
              className="select-sheet-backdrop"
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => {
                if (e.target === e.currentTarget) closeDropdown(true)
              }}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelId}
                className="select-sheet"
                style={sheetMaxHeight ? { maxHeight: sheetMaxHeight } : undefined}
                initial={reduced ? { opacity: 1 } : { y: '100%' }}
                animate={{ y: 0 }}
                exit={reduced ? { opacity: 0 } : { y: '100%' }}
                transition={
                  reduced ? { duration: 0 } : { duration: 0.24, ease: [0.32, 0.72, 0, 1] }
                }
              >
                <div className="select-sheet-head">
                  <strong>{label}</strong>
                  <button
                    type="button"
                    className="select-sheet-close"
                    aria-label={`Close ${label}`}
                    onClick={() => closeDropdown(true)}
                  >
                    <X size={18} weight="bold" aria-hidden="true" />
                  </button>
                </div>
                {menuContent}
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              ref={menuRef}
              className={`select-menu${placement.up ? ' up' : ''}`}
              initial={
                reduced
                  ? { opacity: 1 }
                  : { opacity: 0, y: placement.up ? 4 : -4, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: placement.up ? 4 : -4, scale: 0.98 }
              }
              transition={reduced ? { duration: 0 } : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            >
              {menuContent}
            </motion.div>
          ))}
      </AnimatePresence>
    </div>
  )
}
