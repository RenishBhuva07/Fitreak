import type { Row } from '../shared/model'

export const COMMON_UNITS = ['Bowl', 'Piece', 'Plate', 'Cup', 'Gram', 'ml', 'Serving'] as const

export const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const
export type MealOption = (typeof MEAL_OPTIONS)[number]

export interface FoodSuggestion {
  name: string
  quantity: number
  unit: string
  kcal: number
  category: string
  updatedAt: string
  source: 'remembered' | 'recent'
}

export function isMealOption(value: string): value is MealOption {
  const normalized = value.trim().toLowerCase()
  return MEAL_OPTIONS.some((m) => m.toLowerCase() === normalized)
}

export function normalizeMealOption(value: string): MealOption | null {
  const normalized = value.trim().toLowerCase()
  return MEAL_OPTIONS.find((m) => m.toLowerCase() === normalized) ?? null
}

export function deriveFoodSuggestions(
  nutritionRows: readonly Row<'nutrition'>[],
  rememberedFoodRows: readonly Row<'remembered_foods'>[],
  query: string,
  limit = 8,
): {
  remembered: FoodSuggestion[]
  recent: FoodSuggestion[]
  matches: FoodSuggestion[]
} {
  const seen = new Set<string>()
  const remembered: FoodSuggestion[] = []
  const recent: FoodSuggestion[] = []

  for (const row of rememberedFoodRows) {
    const clean = (row.name ?? '').trim()
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    remembered.push({
      name: clean,
      quantity: row.quantity,
      unit: row.unit ?? 'Serving',
      kcal: row.kcal,
      category: row.category ?? '',
      updatedAt: row.updated_at ?? row.created_at ?? '',
      source: 'remembered',
    })
  }

  for (const row of nutritionRows) {
    const clean = (row.name ?? '').trim()
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    recent.push({
      name: clean,
      quantity: row.quantity,
      unit: row.unit ?? 'Serving',
      kcal: row.kcal,
      category: row.category ?? '',
      updatedAt: row.created_at ?? '',
      source: 'recent',
    })
  }

  const all = [...remembered, ...recent]
  const q = query.trim().toLowerCase()
  const matches = q
    ? all.filter((item) => item.name.toLowerCase().includes(q)).slice(0, limit)
    : all.slice(0, limit)

  return {
    remembered: remembered.slice(0, limit),
    recent: recent.slice(0, limit),
    matches,
  }
}

export function deriveUnitOptions(
  nutritionRows: readonly Row<'nutrition'>[],
  rememberedFoodRows: readonly Row<'remembered_foods'>[],
  currentUnit: string,
): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  function add(unit: string | undefined) {
    const clean = (unit ?? '').trim()
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) return
    seen.add(key)
    result.push(clean)
  }

  for (const u of COMMON_UNITS) add(u)
  for (const row of rememberedFoodRows) add(row.unit)
  for (const row of nutritionRows) add(row.unit)
  if (currentUnit) add(currentUnit)

  return result
}

export function deriveCustomCategories(
  nutritionRows: readonly Row<'nutrition'>[],
  rememberedFoodRows: readonly Row<'remembered_foods'>[],
  limit = 6,
): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  function add(cat: string | undefined) {
    const clean = (cat ?? '').trim()
    const key = clean.toLowerCase()
    if (!clean || isMealOption(clean) || seen.has(key)) return
    seen.add(key)
    result.push(clean)
  }

  for (const row of rememberedFoodRows) add(row.category)
  for (const row of nutritionRows) add(row.category)

  return result.slice(0, limit)
}
