import { Compass, Sparkle, Trophy } from '@phosphor-icons/react'
import type { WeeklyReviewContent } from './weeklyReportHelpers'

export function WeeklyReviewSection({ review }: { review: WeeklyReviewContent }) {
  return (
    <section className="report-section" aria-labelledby="report-review-heading">
      <h2 id="report-review-heading" className="report-section-title">
        Your week in review
      </h2>

      <article className="panel report-review-card">
        <div className="report-review-header">
          <span className="report-review-icon" aria-hidden="true">
            {review.tone === 'celebration' ? (
              <Trophy size={20} weight="duotone" />
            ) : review.tone === 'steady' ? (
              <Sparkle size={20} weight="duotone" />
            ) : (
              <Compass size={20} weight="duotone" />
            )}
          </span>
          <h3 className="report-review-headline">{review.headline}</h3>
        </div>

        <p className="report-review-body">{review.body}</p>

        {review.nextFocus && (
          <div className="report-review-focus">
            <span className="report-review-focus-label">Next focus</span>
            <p className="report-review-focus-copy">{review.nextFocus}</p>
          </div>
        )}
      </article>
    </section>
  )
}
