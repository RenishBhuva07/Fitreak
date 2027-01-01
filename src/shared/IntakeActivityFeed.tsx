import { Link } from 'react-router'
import { ClipboardText, Drop, ForkKnife, Pill } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EmptyState } from './EmptyState'
import type { IntakeFeedItem, IntakeFeedKind } from './intakeFeed'

const KIND_ICONS: Record<IntakeFeedKind, typeof Drop> = {
  water: Drop,
  nutrition: ForkKnife,
  supplement: Pill,
}

const ROW_TRANSITION = {
  duration: 0.2,
  ease: [0.23, 1, 0.32, 1] as const,
}

export interface IntakeActivityFeedProps {
  items: readonly IntakeFeedItem[]
  heading?: string
  showCount?: boolean
}

export function IntakeActivityFeed({
  items,
  heading = "Today's intake",
  showCount = true,
}: IntakeActivityFeedProps) {
  const prefersReducedMotion = useReducedMotion()
  const appReduced =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  const reduceMotion = Boolean(prefersReducedMotion || appReduced)

  return (
    <section className="intake-feed-section" aria-label={heading}>
      <div className="intake-feed-header">
        <h2>{heading}</h2>
        {showCount && items.length > 0 && (
          <span className="intake-feed-count">
            {items.length} {items.length === 1 ? 'entry' : 'entries'}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={<ClipboardText size={22} weight="duotone" />}
          title="A fresh start. Make it count."
          description="Your water, meals, and supplements will appear here."
        />
      ) : (
        <div className="intake-feed" role="list">
          {reduceMotion ? (
            items.map((item) => {
              const Icon = KIND_ICONS[item.kind]
              return (
                <div key={item.id} className="intake-feed-item" role="listitem">
                  <Link className="intake-feed-row" to={item.to}>
                    <span className="intake-feed-icon" aria-hidden="true">
                      <Icon size={18} weight="duotone" />
                    </span>
                    <span className="intake-feed-meta">
                      <strong className="intake-feed-title">{item.title}</strong>
                      {item.timeLabel && (
                        <time className="intake-feed-time" dateTime={item.createdAt}>
                          {item.timeLabel}
                        </time>
                      )}
                    </span>
                    <span className="intake-feed-amount">{item.amount}</span>
                  </Link>
                </div>
              )
            })
          ) : (
            <AnimatePresence initial={false}>
              {items.map((item) => {
                const Icon = KIND_ICONS[item.kind]
                return (
                  <motion.div
                    key={item.id}
                    className="intake-feed-item"
                    role="listitem"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={ROW_TRANSITION}
                  >
                    <Link className="intake-feed-row" to={item.to}>
                      <span className="intake-feed-icon" aria-hidden="true">
                        <Icon size={18} weight="duotone" />
                      </span>
                      <span className="intake-feed-meta">
                        <strong className="intake-feed-title">{item.title}</strong>
                        {item.timeLabel && (
                          <time className="intake-feed-time" dateTime={item.createdAt}>
                            {item.timeLabel}
                          </time>
                        )}
                      </span>
                      <span className="intake-feed-amount">{item.amount}</span>
                    </Link>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          )}
        </div>
      )}
    </section>
  )
}
