import type { CSSProperties, ReactNode } from 'react'

export function SkeletonStatus({ label = 'Loading content' }: { label?: string }) {
  return (
    <span className="sr-only" role="status" aria-live="polite">
      {label}
    </span>
  )
}

export function SkeletonBox({
  className = '',
  width,
  height,
  radius,
  style,
}: {
  className?: string
  width?: number | string
  height?: number | string
  radius?: number | string
  style?: CSSProperties
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-bone ${className}`.trim()}
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  )
}

export function SkeletonText({
  variant = 'medium',
  width,
  height,
  className = '',
}: {
  variant?: 'short' | 'medium' | 'long' | 'tall'
  width?: number | string
  height?: number | string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-line ${variant} ${className}`.trim()}
      style={width !== undefined || height !== undefined ? { width, height } : undefined}
    />
  )
}

export function SkeletonHeading({
  size = 'md',
  width,
  className = '',
}: {
  size?: 'md' | 'lg'
  width?: number | string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-bone skeleton-heading ${size === 'lg' ? 'lg' : ''} ${className}`.trim()}
      style={width !== undefined ? { width } : undefined}
    />
  )
}

export function SkeletonMetric({
  width = 112,
  height = 46,
  className = '',
}: {
  width?: number | string
  height?: number | string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-bone skeleton-metric ${className}`.trim()}
      style={{ width, height }}
    />
  )
}

export function SkeletonIcon({ size = 24 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="skeleton-circle" style={{ width: size, height: size }} />
  )
}

export function SkeletonAvatar({ size = 44 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="skeleton-circle" style={{ width: size, height: size }} />
  )
}

export function SkeletonProgress({
  variant = 'bar',
  size = 84,
}: {
  variant?: 'bar' | 'ring'
  size?: number
}) {
  if (variant === 'ring') {
    return (
      <span aria-hidden="true" className="skeleton-circle" style={{ width: size, height: size }} />
    )
  }
  return <span aria-hidden="true" className="skeleton-bone skeleton-bar" />
}

export function SkeletonCard({
  variant = 'panel',
  className = '',
  children,
}: {
  variant?: 'panel' | 'hero' | 'tile'
  className?: string
  children: ReactNode
}) {
  const base =
    variant === 'hero'
      ? 'skeleton skeleton-hero hero'
      : variant === 'tile'
        ? 'skeleton skeleton-tile tile stack'
        : 'panel stack'
  return (
    <section aria-hidden="true" className={`${base} ${className}`.trim()}>
      {children}
    </section>
  )
}

export function SkeletonListItem({ trailing = true }: { trailing?: boolean }) {
  return (
    <div aria-hidden="true" className="panel row skeleton-list-item">
      <div className="stack" style={{ gap: 8, flex: 1 }}>
        <SkeletonText variant="medium" />
        <SkeletonText variant="short" />
      </div>
      {trailing && <SkeletonBox width={68} height={18} radius={999} />}
    </div>
  )
}

export function SkeletonChart({ titleWidth = '42%' }: { titleWidth?: string }) {
  return (
    <section aria-hidden="true" className="panel stack">
      <SkeletonHeading width={titleWidth} />
      <div className="skeleton-chart-area" />
    </section>
  )
}

export function SkeletonGrid({ count, children }: { count?: number; children?: ReactNode }) {
  if (children) {
    return (
      <div aria-hidden="true" className="grid">
        {children}
      </div>
    )
  }
  return (
    <div aria-hidden="true" className="grid">
      {Array.from({ length: count ?? 4 }, (_, i) => (
        <SkeletonCard key={i} variant="tile">
          <div className="row">
            <SkeletonIcon size={22} />
            <SkeletonText width="52%" />
          </div>
          <SkeletonMetric width="68%" height={40} />
          <SkeletonProgress />
        </SkeletonCard>
      ))}
    </div>
  )
}

function SkeletonHeader({
  hasBack = false,
  action = 'none',
}: {
  hasBack?: boolean
  action?: 'none' | 'button' | 'profile'
}) {
  return (
    <header aria-hidden="true">
      {hasBack && <SkeletonAvatar size={44} />}
      <div style={{ flex: 1 }}>
        <SkeletonHeading size="lg" width="44%" />
      </div>
      {action === 'button' && <SkeletonBox width={132} height={44} radius={15} />}
      {action === 'profile' && (
        <>
          <span className="skeleton-pill" />
          <SkeletonAvatar size={44} />
        </>
      )}
    </header>
  )
}

export function TodaySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Fitreak" className="skeleton-screen">
      <SkeletonStatus label="Loading Today dashboard" />
      <header aria-hidden="true">
        <div className="stack" style={{ gap: 8, flex: 1 }}>
          <SkeletonText width={140} />
          <SkeletonHeading size="lg" width={210} />
        </div>
        <span className="skeleton-pill" />
        <SkeletonAvatar size={44} />
      </header>
      <div className="wide" aria-hidden="true">
        <section>
          <div className="week">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="stack" style={{ justifyItems: 'center', gap: 8 }}>
                <SkeletonBox width={14} height={12} radius={4} />
                <SkeletonAvatar size={34} />
              </div>
            ))}
          </div>
          <SkeletonCard variant="hero" className="training">
            <div className="row">
              <SkeletonText width={120} />
              <SkeletonAvatar size={44} />
            </div>
            <SkeletonHeading size="lg" width="62%" />
            <div className="row">
              <div className="stack" style={{ gap: 8, flex: 1 }}>
                <SkeletonMetric width={132} height={56} />
                <SkeletonText width={110} />
              </div>
              <SkeletonProgress variant="ring" size={84} />
            </div>
            <span className="skeleton-bone skeleton-button" />
          </SkeletonCard>
        </section>
        <section>
          <SkeletonHeading width={120} />
          <div aria-hidden="true" className="grid daily-log-grid">
            <SkeletonCard variant="tile">
              <div className="row">
                <SkeletonIcon size={22} />
                <SkeletonText width="48%" />
              </div>
              <SkeletonMetric width="68%" height={40} />
              <SkeletonText width="62%" />
            </SkeletonCard>
            <SkeletonCard variant="tile">
              <div className="row">
                <SkeletonIcon size={22} />
                <SkeletonText width="54%" />
              </div>
              <SkeletonMetric width="68%" height={40} />
              <SkeletonProgress />
              <SkeletonText width="66%" />
            </SkeletonCard>
            <SkeletonCard variant="tile" className="tile-full">
              <div className="row">
                <SkeletonIcon size={22} />
                <SkeletonText width={88} />
              </div>
              <div className="treadmill-metrics">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="stack" style={{ gap: 6 }}>
                    <SkeletonMetric width="82%" height={40} />
                    <SkeletonText width="52%" />
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard variant="tile" className="tile-full">
              <div className="tile-header-row">
                <div className="row" style={{ flex: 1 }}>
                  <SkeletonIcon size={22} />
                  <SkeletonText width={104} />
                </div>
                <SkeletonAvatar size={36} />
              </div>
              <SkeletonMetric width={96} height={40} />
              <SkeletonProgress />
              <div className="supplement-tiles" data-count="2">
                {Array.from({ length: 2 }, (_, i) => (
                  <div key={i} className="supplement-tile supplement-tile-skeleton">
                    <SkeletonBox width={38} height={38} radius={10} />
                    <div className="supplement-tile-body">
                      <SkeletonText width="74%" />
                      <SkeletonText width={44} />
                    </div>
                    <SkeletonAvatar size={22} />
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard variant="tile">
              <div className="row">
                <SkeletonIcon size={22} />
                <SkeletonText width="46%" />
              </div>
              <SkeletonMetric width="64%" height={40} />
              <SkeletonText width="58%" />
              <div className="weekly-strip">
                {Array.from({ length: 7 }, (_, i) => (
                  <div key={i} className="weekly-strip-col">
                    <span className="weekly-strip-slot">
                      {i === 5 ? <SkeletonBox width={22} height={22} radius={6} /> : null}
                    </span>
                    <SkeletonText width={10} />
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard variant="tile">
              <div className="row">
                <SkeletonIcon size={22} />
                <SkeletonText width="52%" />
              </div>
              <SkeletonMetric width="64%" height={40} />
              <SkeletonText width="64%" />
              <div className="weekly-strip">
                {Array.from({ length: 7 }, (_, i) => (
                  <div key={i} className="weekly-strip-col">
                    <span className="weekly-strip-slot">
                      <SkeletonAvatar size={16} />
                    </span>
                    <SkeletonText width={10} />
                  </div>
                ))}
              </div>
            </SkeletonCard>
          </div>
        </section>
      </div>
    </div>
  )
}

export function WorkoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Routine" className="skeleton-screen">
      <SkeletonStatus label="Loading Routine" />
      <SkeletonHeader />
      <SkeletonCard variant="hero">
        <SkeletonText width={112} />
        <SkeletonHeading size="lg" width="62%" />
        <SkeletonText width="48%" />
        <div className="routine-skeleton-metrics" aria-hidden="true">
          <SkeletonBox height={44} radius={12} />
          <SkeletonBox height={44} radius={12} />
          <SkeletonBox height={44} radius={12} />
        </div>
        <SkeletonBox height={8} radius={20} />
        <span className="skeleton-bone skeleton-button" />
      </SkeletonCard>
      <div className="grid" aria-hidden="true">
        <SkeletonCard>
          <SkeletonBox height={28} width={28} radius={999} />
          <SkeletonText width="64%" />
          <SkeletonText width="82%" />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonBox height={28} width={28} radius={999} />
          <SkeletonText width="56%" />
          <SkeletonText width="78%" />
        </SkeletonCard>
      </div>
      <SkeletonCard>
        <SkeletonHeading width={140} />
        <SkeletonListItem />
        <SkeletonListItem />
        <SkeletonListItem />
      </SkeletonCard>
      <SkeletonCard>
        <SkeletonHeading width={110} />
        <div className="routine-week-grid" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <SkeletonBox key={i} height={64} radius={14} />
          ))}
        </div>
      </SkeletonCard>
      <SkeletonHeading width={140} />
      <div className="stack" aria-hidden="true">
        <SkeletonListItem />
        <SkeletonListItem />
      </div>
    </div>
  )
}

export function PlanSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Training Plan" className="skeleton-screen">
      <SkeletonStatus label="Loading Training Plan" />
      <SkeletonHeader hasBack />
      {Array.from({ length: 3 }, (_, i) => (
        <SkeletonCard key={i}>
          <div className="row">
            <SkeletonHeading width="36%" />
            <SkeletonBox width={80} height={34} radius={999} />
          </div>
          <div className="grid">
            <SkeletonBox height={48} radius={15} />
            <SkeletonBox height={48} radius={15} />
          </div>
        </SkeletonCard>
      ))}
    </div>
  )
}

export function SessionSkeleton({ summary = false }: { summary?: boolean }) {
  return (
    <div
      aria-busy="true"
      aria-label={summary ? 'Loading Workout Summary' : 'Loading Workout Session'}
      className="skeleton-screen"
    >
      <SkeletonStatus label={summary ? 'Loading Workout Summary' : 'Loading Workout Session'} />
      <SkeletonHeader hasBack action={summary ? 'none' : 'button'} />
      {summary ? (
        <div className="summary-page stack" aria-hidden="true">
          <SkeletonCard className="summary-hero">
            <div className="stack" style={{ flex: 1 }}>
              <SkeletonText width="28%" />
              <SkeletonHeading size="lg" width="52%" />
              <SkeletonText width="64%" />
            </div>
            <SkeletonBox width={120} height={120} radius={999} />
          </SkeletonCard>
          <div className="summary-stats-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonCard key={i} className="summary-stat-card">
                <SkeletonText width="48%" />
                <SkeletonHeading size="lg" width="62%" />
              </SkeletonCard>
            ))}
          </div>
          <div className="summary-columns">
            <SkeletonCard>
              <SkeletonHeading width="44%" />
              <SkeletonListItem />
              <SkeletonListItem />
              <SkeletonListItem />
            </SkeletonCard>
            <div className="stack">
              <SkeletonCard>
                <SkeletonText width="72%" />
                <SkeletonText variant="short" />
              </SkeletonCard>
              <SkeletonBox height={54} radius={18} />
            </div>
          </div>
        </div>
      ) : (
        <>
          <SkeletonCard>
            <SkeletonText width="48%" />
          </SkeletonCard>
          <SkeletonCard>
            <div className="skeleton-media" />
            <SkeletonHeading size="lg" width="56%" />
            <SkeletonText variant="short" />
            <div className="grid">
              <SkeletonBox height={48} radius={15} />
              <SkeletonBox height={48} radius={15} />
            </div>
            <span className="skeleton-bone skeleton-button" />
          </SkeletonCard>
        </>
      )}
    </div>
  )
}

export function LibrarySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Exercises" className="skeleton-screen">
      <SkeletonStatus label="Loading Exercises" />
      <SkeletonHeader hasBack />
      <SkeletonBox height={48} radius={15} />
      <div className="filter-chips" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonBox key={i} width={78} height={44} radius={999} />
        ))}
      </div>
      <div className="wide library-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonCard key={i} className="library-card">
            <div className="row">
              <SkeletonHeading width="56%" />
              <SkeletonBox width={68} height={26} radius={999} />
            </div>
            <div className="skeleton-media" />
            <SkeletonText variant="long" />
            <SkeletonText variant="medium" />
          </SkeletonCard>
        ))}
      </div>
    </div>
  )
}

export function IntakeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Intake" className="skeleton-screen">
      <SkeletonStatus label="Loading Intake" />
      <SkeletonHeader />
      <SkeletonGrid count={3} />
      <SkeletonHeading width={170} />
      <div className="stack" aria-hidden="true">
        <SkeletonListItem />
        <SkeletonListItem />
        <SkeletonListItem />
      </div>
    </div>
  )
}

export function WaterSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Water" className="water">
      <SkeletonStatus label="Loading Water tracking" />
      <SkeletonHeader hasBack />
      <div className="stack readout" aria-hidden="true" style={{ justifyItems: 'center' }}>
        <SkeletonMetric width={150} height={60} />
        <SkeletonText width={130} />
        <SkeletonProgress />
      </div>
      <SkeletonCard>
        <div className="actions">
          <SkeletonBox height={48} radius={15} />
          <SkeletonBox height={48} radius={15} />
          <SkeletonBox height={48} radius={15} />
        </div>
        <SkeletonBox height={48} radius={15} />
      </SkeletonCard>
    </div>
  )
}

export function NutritionSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Nutrition" className="skeleton-screen">
      <SkeletonStatus label="Loading Nutrition" />
      <SkeletonHeader hasBack />
      <SkeletonCard>
        <SkeletonMetric width={140} height={48} />
        <SkeletonProgress />
        <div className="grid">
          <SkeletonBox height={48} radius={15} />
          <SkeletonBox height={48} radius={15} />
        </div>
        <span className="skeleton-bone skeleton-button" />
      </SkeletonCard>
      <SkeletonListItem />
      <SkeletonListItem />
    </div>
  )
}

export function SupplementsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Supplements" className="skeleton-screen">
      <SkeletonStatus label="Loading Supplements" />
      <SkeletonHeader hasBack />
      <SkeletonCard>
        <SkeletonHeading width="48%" />
        <div className="actions">
          <SkeletonBox height={44} radius={999} />
          <SkeletonBox height={44} radius={999} />
        </div>
      </SkeletonCard>
      <SkeletonListItem />
      <SkeletonListItem />
    </div>
  )
}

export function TreadmillSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Treadmill" className="skeleton-screen">
      <SkeletonStatus label="Loading Treadmill" />
      <SkeletonHeader hasBack />
      <div className="wide" aria-hidden="true">
        <SkeletonCard>
          <SkeletonMetric width={120} height={48} />
          <SkeletonBox height={48} radius={15} />
          <SkeletonBox height={48} radius={15} />
          <span className="skeleton-bone skeleton-button" />
        </SkeletonCard>
        <div className="stack">
          <SkeletonChart />
          <SkeletonListItem />
        </div>
      </div>
    </div>
  )
}

export function WeightSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Weight" className="skeleton-screen">
      <SkeletonStatus label="Loading Weight" />
      <SkeletonHeader hasBack />
      <SkeletonCard>
        <SkeletonMetric width={128} height={52} />
        <SkeletonBox height={48} radius={15} />
        <span className="skeleton-bone skeleton-button" />
      </SkeletonCard>
      <SkeletonChart />
      <SkeletonListItem />
    </div>
  )
}

export function ProgressSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Progress" className="skeleton-screen">
      <SkeletonStatus label="Loading Progress" />
      <SkeletonHeader action="button" />
      <div className="tabs" aria-hidden="true">
        <SkeletonBox height={48} radius={15} />
        <SkeletonBox height={48} radius={15} />
        <SkeletonBox height={48} radius={15} />
      </div>
      <div className="wide" aria-hidden="true">
        <section>
          <SkeletonCard variant="hero">
            <SkeletonHeading width="46%" />
            <SkeletonMetric width={132} height={48} />
            <SkeletonText width="40%" />
          </SkeletonCard>
          <div className="calendar">
            {Array.from({ length: 14 }, (_, i) => (
              <SkeletonAvatar key={i} size={32} />
            ))}
          </div>
          <SkeletonCard>
            <div className="row">
              <SkeletonProgress variant="ring" size={76} />
              <SkeletonText width="56%" />
            </div>
            <SkeletonText variant="long" />
          </SkeletonCard>
        </section>
        <section>
          <SkeletonChart />
          <SkeletonChart />
        </section>
      </div>
    </div>
  )
}

export function WeeklyReportSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Weekly Report" className="skeleton-screen">
      <SkeletonStatus label="Loading Weekly Report" />
      <SkeletonHeader hasBack />
      <div className="row" style={{ justifyContent: 'space-between', paddingBlock: 6 }} aria-hidden="true">
        <SkeletonBox width={38} height={38} radius={999} />
        <div className="stack" style={{ alignItems: 'center', gap: 6 }}>
          <SkeletonText width={92} />
          <SkeletonText width={140} />
        </div>
        <SkeletonBox width={38} height={38} radius={999} />
      </div>
      <SkeletonCard variant="hero">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="stack" style={{ flex: 1 }}>
            <SkeletonText width={128} />
            <SkeletonMetric width={110} height={52} />
            <SkeletonText width={148} />
          </div>
          <SkeletonBox width={104} height={104} radius={999} />
        </div>
        <SkeletonText width="72%" />
      </SkeletonCard>
      <SkeletonHeading width={90} />
      <div className="grid" aria-hidden="true">
        <SkeletonCard>
          <SkeletonText width={68} />
          <SkeletonMetric width={64} height={44} />
          <SkeletonText width="75%" />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonText width={88} />
          <SkeletonMetric width={96} height={44} />
          <SkeletonText width="70%" />
        </SkeletonCard>
      </div>
      <SkeletonHeading width={110} />
      <div className="grid" aria-hidden="true">
        <SkeletonCard>
          <SkeletonText width={74} />
          <SkeletonMetric width={78} height={44} />
          <SkeletonBox height={6} radius={20} />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonText width={68} />
          <SkeletonMetric width={64} height={44} />
          <SkeletonBox height={6} radius={20} />
        </SkeletonCard>
      </div>
      <SkeletonCard>
        <SkeletonText width={150} />
        <SkeletonMetric width={84} height={44} />
        <SkeletonBox height={6} radius={20} />
      </SkeletonCard>
      <SkeletonHeading width={140} />
      <SkeletonListItem />
      <SkeletonHeading width={160} />
      <SkeletonCard>
        <SkeletonHeading width="56%" />
        <SkeletonText width="92%" />
        <SkeletonText width="68%" />
      </SkeletonCard>
    </div>
  )
}

export function ProfileSkeleton({ isSettings = false }: { isSettings?: boolean }) {
  if (isSettings) {
    return (
      <div aria-busy="true" aria-label="Loading Settings" className="skeleton-screen">
        <SkeletonStatus label="Loading Settings" />
        <SkeletonHeader hasBack={false} />
        <SkeletonCard>
          <SkeletonHeading width="32%" />
          <SkeletonBox height={42} radius={14} />
          <div className="row" style={{ gap: 16 }}>
            <SkeletonAvatar size={44} />
            <SkeletonAvatar size={44} />
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonHeading width="44%" />
          <SkeletonListItem trailing={false} />
          <SkeletonListItem trailing={false} />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonHeading width="34%" />
          <SkeletonListItem />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonHeading width="30%" />
          <SkeletonListItem />
          <SkeletonListItem />
        </SkeletonCard>
      </div>
    )
  }

  return (
    <div aria-busy="true" aria-label="Loading Profile" className="skeleton-screen">
      <SkeletonStatus label="Loading Profile" />
      <SkeletonHeader hasBack action="profile" />
      <div className="skeleton-hero profile-hero" aria-hidden="true">
        <SkeletonAvatar size={128} />
        <SkeletonHeading width={160} />
        <SkeletonText width={110} />
      </div>
      <SkeletonCard>
        <SkeletonHeading width="40%" />
        <SkeletonListItem trailing={false} />
        <SkeletonListItem trailing={false} />
        <SkeletonListItem trailing={false} />
      </SkeletonCard>
      <div className="profile-goals-grid">
        <SkeletonCard>
          <SkeletonText variant="short" />
          <SkeletonHeading size="lg" width="54%" />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonText variant="short" />
          <SkeletonHeading size="lg" width="60%" />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonText variant="short" />
          <SkeletonHeading size="lg" width="62%" />
        </SkeletonCard>
      </div>
    </div>
  )
}

function EditProfileSkeletonRow({
  labelWidth,
  valueWidth,
  goal = false,
}: {
  labelWidth: number
  valueWidth: number
  goal?: boolean
}) {
  return (
    <div className={goal ? 'edit-profile-row edit-profile-row--goal' : 'edit-profile-row'}>
      <div className="edit-profile-row-label">
        <SkeletonBox width={20} height={20} radius={6} />
        <SkeletonText width={labelWidth} height={14} />
      </div>
      <div className="edit-profile-value-wrap">
        <SkeletonText width={valueWidth} height={goal ? 26 : 18} />
      </div>
    </div>
  )
}

export function EditProfileSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Edit profile"
      className="skeleton-screen edit-profile-page"
    >
      <SkeletonStatus label="Loading Edit profile" />
      <SkeletonHeader hasBack />
      <div className="profile-avatar-editor" aria-hidden="true">
        <SkeletonAvatar size={128} />
        <SkeletonHeading width={150} />
        <SkeletonText width={220} />
      </div>
      <div className="edit-profile-sections" aria-hidden="true">
        <div className="settings-section">
          <SkeletonHeading width={168} />
          <div className="settings-card edit-profile-card">
            <EditProfileSkeletonRow labelWidth={96} valueWidth={112} />
            <EditProfileSkeletonRow labelWidth={122} valueWidth={136} />
            <EditProfileSkeletonRow labelWidth={102} valueWidth={132} />
            <EditProfileSkeletonRow labelWidth={54} valueWidth={72} />
          </div>
        </div>
        <div className="settings-section">
          <SkeletonHeading width={128} />
          <div className="settings-card edit-profile-card">
            <EditProfileSkeletonRow labelWidth={96} valueWidth={68} goal />
            <EditProfileSkeletonRow labelWidth={108} valueWidth={84} goal />
            <EditProfileSkeletonRow labelWidth={116} valueWidth={90} goal />
          </div>
        </div>
      </div>
    </div>
  )
}

export function OnboardingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Onboarding" className="center">
      <SkeletonStatus label="Loading Onboarding" />
      <SkeletonProgress />
      <SkeletonHeading size="lg" width="70%" />
      <SkeletonCard>
        <SkeletonBox height={48} radius={15} />
        <SkeletonBox height={48} radius={15} />
        <span className="skeleton-bone skeleton-button" />
      </SkeletonCard>
    </div>
  )
}

export function AuthSkeleton() {
  return (
    <main aria-busy="true" aria-label="Loading Fitreak" className="center">
      <SkeletonStatus label="Loading Fitreak" />
      <div className="brand" aria-hidden="true">
        <SkeletonBox width={36} height={32} radius={8} />
        <SkeletonHeading width={110} />
      </div>
      <SkeletonCard>
        <SkeletonHeading width="46%" />
        <SkeletonBox height={48} radius={15} />
        <SkeletonBox height={48} radius={15} />
        <span className="skeleton-bone skeleton-button" />
      </SkeletonCard>
    </main>
  )
}

export function ExerciseDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Exercise details"
      className="skeleton-screen exercise-detail"
    >
      <SkeletonStatus label="Loading Exercise details" />
      <SkeletonHeader hasBack />
      <SkeletonCard className="exercise-detail-media">
        <SkeletonBox className="skeleton-media" height={220} radius={16} />
        <SkeletonBox width={120} height={40} radius={12} />
      </SkeletonCard>
      <div className="exercise-detail-muscles">
        <SkeletonCard>
          <SkeletonText variant="short" />
          <SkeletonText variant="medium" />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonText variant="short" />
          <SkeletonText variant="medium" />
        </SkeletonCard>
      </div>
      <SkeletonCard>
        <SkeletonHeading width="48%" />
        <SkeletonText variant="long" />
        <SkeletonText variant="long" />
        <SkeletonText variant="medium" />
      </SkeletonCard>
    </div>
  )
}

export function RouteSkeleton({ pathname }: { pathname: string }) {
  if (pathname === '/onboarding') return <OnboardingSkeleton />
  if (pathname === '/workout' || pathname === '/routine') return <WorkoutSkeleton />
  if (pathname === '/workout/plan') return <PlanSkeleton />
  if (pathname === '/workout/session') return <SessionSkeleton />
  if (pathname === '/workout/summary') return <SessionSkeleton summary />
  if (pathname === '/exercises') return <LibrarySkeleton />
  if (pathname.startsWith('/exercises/')) return <ExerciseDetailSkeleton />
  if (pathname === '/intake') return <IntakeSkeleton />
  if (pathname === '/water') return <WaterSkeleton />
  if (pathname === '/nutrition') return <NutritionSkeleton />
  if (pathname === '/supplements') return <SupplementsSkeleton />
  if (pathname === '/treadmill') return <TreadmillSkeleton />
  if (pathname === '/weight') return <WeightSkeleton />
  if (pathname === '/progress') return <ProgressSkeleton />
  if (pathname === '/progress/report') return <WeeklyReportSkeleton />
  if (pathname === '/settings') return <ProfileSkeleton isSettings />
  if (pathname === '/profile/edit') return <EditProfileSkeleton />
  if (pathname === '/profile' || pathname === '/notifications') return <ProfileSkeleton />
  return <TodaySkeleton />
}

export function Skeleton() {
  return <TodaySkeleton />
}
