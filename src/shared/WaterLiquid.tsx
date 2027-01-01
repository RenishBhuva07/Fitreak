export function WaterLiquid({
  ml,
  goal,
  variant = 'screen',
}: {
  ml: number
  goal: number
  variant?: 'screen' | 'card'
}) {
  const safeGoal = Math.max(1, goal)
  const fillPercent = ml > 0 ? Math.min(100, Math.max(0, (ml * 100) / safeGoal)) : 0
  return (
    <div className={variant === 'card' ? 'tank tile-water-tank' : 'tank'} aria-hidden="true">
      <div
        className="liquid"
        hidden={!ml}
        style={{ transform: `translateY(${100 - fillPercent}%)` }}
      >
        <svg viewBox="0 0 400 40" preserveAspectRatio="none">
          <path d="M0 20Q50 0 100 20T200 20T300 20T400 20V40H0Z" />
        </svg>
      </div>
    </div>
  )
}
