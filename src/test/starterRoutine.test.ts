import { expect, it } from 'vitest'
import {
  starterExerciseNames,
  starterRoutine,
  starterPlans,
  suggestLoads,
} from '../features/starterRoutine'

it('keeps the starter split on Monday through Saturday with 34 ordered assignments', () => {
  expect(starterRoutine.map((day) => day.weekday)).toEqual([0, 1, 2, 3, 4, 5])
  expect(starterRoutine.map((day) => day.exercises.length)).toEqual([6, 6, 5, 6, 6, 5])
  expect(starterExerciseNames).toHaveLength(22)
  expect(starterRoutine.every((day) => day.exercises.at(-1) === 'Treadmill Run')).toBe(true)
  expect(starterRoutine[2].exercises.slice(1, 3)).toEqual([
    'Machine Chest Fly',
    'Decline Dumbbell Fly',
  ])
  expect(starterRoutine[5].exercises.slice(1, 3)).toEqual([
    'Decline Dumbbell Fly',
    'Machine Chest Fly',
  ])
})

it('uses three independent editable sets and a single 15-minute run', () => {
  const plans = starterPlans()
  for (const plan of plans) {
    for (const move of plan.items.slice(0, -1))
      expect(move.series).toEqual(Array.from({ length: 3 }, () => ({ kg: null, reps: 12 })))
    expect(plan.items.at(-1)).toMatchObject({
      seconds: 900,
      reps: null,
      kg: null,
    })
    expect(plan.items.at(-1)).not.toHaveProperty('speed')
    expect(plan.items.at(-1)).not.toHaveProperty('incline')
  }
  const item = plans[0].items[0]
  const previous = {
    ...item,
    result: 'done' as const,
    series: [
      { reps: 9, kg: 20 },
      { reps: 8, kg: 15 },
      { reps: 7, kg: 10 },
    ],
  }
  const result = suggestLoads(
    [
      {
        ...item,
        series: [
          { reps: 12, kg: 30 },
          { reps: 12, kg: null },
          { reps: 12, kg: null },
        ],
      },
    ],
    [
      {
        id: 's',
        user_id: 'owner',
        version: 1,
        created_at: '2026-12-01',
        day: '2026-12-01',
        finished: '2026-12-01',
        name: 'Earlier',
        items: [previous],
      },
    ],
  )
  expect(result[0].series).toEqual([
    { reps: 12, kg: 30 },
    { reps: 12, kg: 15 },
    { reps: 12, kg: 10 },
  ])
  expect(item.series?.[1].kg).toBeNull()
  expect(previous.series[1]).toEqual({ reps: 8, kg: 15 })
})
