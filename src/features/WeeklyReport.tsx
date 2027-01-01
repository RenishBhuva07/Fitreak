import { useState } from 'react'
import { useFit } from '../app/context'
import { shift, week } from '../shared/model'
import { joinDay } from '../shared/activity'
import { periodComparison } from '../shared/reports'
import { Header } from '../shared/ui'
import { WeeklyReportNavigator } from './report/WeeklyReportNavigator'
import { TrainingConsistencyHero } from './report/TrainingConsistencyHero'
import { WeeklyTrainingMetrics } from './report/WeeklyTrainingMetrics'
import { WeeklyHabitMetrics } from './report/WeeklyHabitMetrics'
import { PersonalRecordsSection } from './report/PersonalRecordsSection'
import { WeeklyReviewSection } from './report/WeeklyReviewSection'
import { buildWeeklyReview } from './report/weeklyReportHelpers'

export default function WeeklyReport() {
  const { data, today } = useFit()
  const [anchor, setAnchor] = useState(today)
  const [dir, setDir] = useState<1 | -1>(1)

  const start = joinDay(data, today)
  const currentWeekStart = week(today)[0]
  const comparison = periodComparison(data, anchor, shift(anchor, -7), today)
  const report = comparison.current
  const review = buildWeeklyReview(comparison, data)

  const canGoBack = shift(report.weekStart, -1) >= week(start)[0]
  const canGoForward = report.weekStart < currentWeekStart

  return (
    <div className="report-page">
      <Header title="Weekly report" to="/progress" />

      <WeeklyReportNavigator
        weekStart={report.weekStart}
        weekEnd={report.weekEnd}
        currentWeekStart={currentWeekStart}
        direction={dir}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onPrev={() => {
          setDir(-1)
          setAnchor((d) => shift(d, -7))
        }}
        onNext={() => {
          setDir(1)
          setAnchor((d) => shift(d, 7))
        }}
      />

      <div key={report.weekStart} className={`report-content tab-switch ${dir < 0 ? 'back' : 'forward'}`}>
        <TrainingConsistencyHero report={report} />
        <WeeklyTrainingMetrics comparison={comparison} />
        <WeeklyHabitMetrics comparison={comparison} />
        <PersonalRecordsSection records={report.personalRecords} />
        <WeeklyReviewSection review={review} />
      </div>
    </div>
  )
}
