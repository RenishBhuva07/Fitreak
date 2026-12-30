import type { Move, Row } from '../shared/model'
// Weekdays use Monday = 0. Sunday is reserved for recovery.
export const starterRoutine = [
  {
    weekday: 0,
    name: 'Legs & Shoulders A',
    exercises: [
      'Front Squat',
      'Barbell Reverse Lunge',
      'Glute Bridge',
      'Side-Lying Lateral Raise',
      'EZ-Bar Upright Row',
      'Treadmill Run',
    ],
  },
  {
    weekday: 1,
    name: 'Back & Biceps A',
    exercises: [
      'Reverse Grip Lat Pulldown',
      'Bent-Over Dumbbell Row',
      'Kneeling Cable Row',
      'Dumbbell Biceps Curl',
      'Cross Body Hammer Curl',
      'Treadmill Run',
    ],
  },
  {
    weekday: 2,
    name: 'Chest & Triceps A',
    exercises: [
      'Incline Dumbbell Press',
      'Machine Chest Fly',
      'Decline Dumbbell Fly',
      'Single Arm Tricep Pushdown',
      'Treadmill Run',
    ],
  },
  {
    weekday: 3,
    name: 'Legs & Shoulders B',
    exercises: [
      'Smith Machine Front Squat',
      'Single-Leg Box Squat',
      'Banded Lateral Walk',
      'Glute Bridge',
      'Side-Lying Lateral Raise',
      'Treadmill Run',
    ],
  },
  {
    weekday: 4,
    name: 'Back & Biceps B',
    exercises: [
      'Pull-Up',
      'One Arm Kettlebell Row',
      'Kneeling Cable Row',
      'Incline Dumbbell Curl',
      'Concentration Curl',
      'Treadmill Run',
    ],
  },
  {
    weekday: 5,
    name: 'Chest & Triceps B',
    exercises: [
      'Incline Dumbbell Press',
      'Decline Dumbbell Fly',
      'Machine Chest Fly',
      'Single Arm Tricep Pushdown',
      'Treadmill Run',
    ],
  },
] as const

export const starterExerciseNames = [
  ...new Set(starterRoutine.flatMap((day) => [...day.exercises])),
]

const unloaded = new Set(['Pull-Up', 'Glute Bridge', 'Single-Leg Box Squat', 'Banded Lateral Walk'])

export function starterMove(name: string): Move {
  if (name === 'Treadmill Run')
    return {
      name,
      kind: 'run',
      sets: 1,
      reps: null,
      kg: null,
      seconds: 900,
      speed: null,
      incline: null,
    }
  return {
    name,
    kind: unloaded.has(name) ? 'bodyweight' : 'strength',
    sets: 3,
    reps: null,
    kg: null,
    seconds: null,
    series: Array.from({ length: 3 }, () => ({ reps: 12, kg: null })),
  }
}

export function starterPlans() {
  return starterRoutine.map(({ weekday, name, exercises }) => ({
    weekday,
    name,
    items: exercises.map(starterMove),
  }))
}

export function suggestLoads(items: Move[], sessions: Row<'sessions'>[]): Move[] {
  const history = sessions
    .filter((s) => s.finished)
    .sort((a, b) => (b.finished ?? '').localeCompare(a.finished ?? ''))
  const completed = history.flatMap((session) =>
    session.items.filter((move) => move.result === 'done'),
  )
  return items.map((item) => {
    if (item.kind !== 'strength' || !item.series) return item
    const previous = completed.find((move) => move.name === item.name && move.series)
    return {
      ...item,
      series: item.series.map((set, i) => ({
        ...set,
        kg: set.kg ?? previous?.series?.[i]?.kg ?? null,
      })),
    }
  })
}
