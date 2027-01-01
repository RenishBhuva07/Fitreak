import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  Check,
  Cookie,
  MagnifyingGlass,
  Moon,
  Sun,
  SunHorizon,
} from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Disclosure, Select } from '../shared/ui'
import { ErrorState } from '../shared/ErrorState'
import { FormActions, FormContainer, FormError, FormPage } from '../shared/FormLayout'
import { UnsavedChangesDialog } from '../shared/ConfirmationDialog'
import { useUnsavedChangesGuard } from '../shared/useUnsavedChangesGuard'
import {
  deriveCustomCategories,
  deriveFoodSuggestions,
  deriveUnitOptions,
  MEAL_OPTIONS,
  normalizeMealOption,
  type FoodSuggestion,
  type MealOption,
} from './foodSuggestions'

const CUSTOM_UNIT_VALUE = '__custom__'

const MEAL_ICONS: Record<MealOption, typeof SunHorizon> = {
  Breakfast: SunHorizon,
  Lunch: Sun,
  Dinner: Moon,
  Snack: Cookie,
}

function resolveSafeReturnPath(raw: string | null, fallbackDay: string, today: string): string {
  if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }
  return fallbackDay === today ? '/nutrition' : `/nutrition?date=${fallbackDay}`
}

export default function AddFood() {
  const { data, today, busy, save } = useFit()
  const { entryId } = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const isEdit = Boolean(entryId)
  const existingEntry = useMemo(
    () => (entryId ? data.nutrition.find((row) => row.id === entryId) : undefined),
    [data.nutrition, entryId],
  )

  const paramDate = searchParams.get('date')
  const targetDay =
    existingEntry?.day ??
    (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) && paramDate <= today ? paramDate : today)

  const fromParam =
    searchParams.get('from') ??
    (typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? (location.state as { from: string }).from
      : null)
  const backTo = resolveSafeReturnPath(fromParam, targetDay, today)

  const initialCategory = existingEntry?.category ?? ''
  const initialMeal = normalizeMealOption(initialCategory)

  const [name, setName] = useState(existingEntry?.name ?? '')
  const [quantity, setQuantity] = useState(existingEntry ? String(existingEntry.quantity) : '1')
  const [unit, setUnit] = useState(existingEntry?.unit || 'Serving')
  const [customUnitMode, setCustomUnitMode] = useState(false)
  const [kcal, setKcal] = useState(existingEntry ? String(existingEntry.kcal) : '')
  const [selectedMeal, setSelectedMeal] = useState<MealOption | null>(initialMeal)
  const [customCategory, setCustomCategory] = useState(
    initialMeal ? '' : initialCategory.trim(),
  )
  const [rememberFood, setRememberFood] = useState(false)
  const [selectedBaseline, setSelectedBaseline] = useState<{
    name: string
    quantity: number
    kcal: number
    unit: string
  } | null>(null)
  const [validationError, setValidationError] = useState('')
  const [dirty, setDirty] = useState(false)

  const submittingRef = useRef(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const quantityRef = useRef<HTMLInputElement>(null)
  const kcalRef = useRef<HTMLInputElement>(null)

  const rememberedFoods = useMemo(() => data.remembered_foods ?? [], [data.remembered_foods])

  const suggestions = useMemo(
    () => deriveFoodSuggestions(data.nutrition, rememberedFoods, name),
    [data.nutrition, rememberedFoods, name],
  )

  const unitOptions = useMemo(() => {
    const units = deriveUnitOptions(data.nutrition, rememberedFoods, unit)
    return [
      ...units.map((u) => ({ value: u, label: u })),
      { value: CUSTOM_UNIT_VALUE, label: 'Custom unit…' },
    ]
  }, [data.nutrition, rememberedFoods, unit])

  const customCategorySuggestions = useMemo(
    () => deriveCustomCategories(data.nutrition, rememberedFoods),
    [data.nutrition, rememberedFoods],
  )

  const { confirmOpen, keepEditing, discardAndLeave, allowNextNavigation } =
    useUnsavedChangesGuard({ dirty, disabled: busy })

  if (isEdit && !existingEntry) {
    return (
      <ErrorState
        kind="not-found"
        title="Food entry not found."
        description="This entry may have been deleted."
        primaryLabel="Back to Nutrition"
        primaryTo={backTo}
      />
    )
  }

  function applySuggestion(item: FoodSuggestion) {
    setName(item.name)
    setQuantity(String(item.quantity))
    setUnit(item.unit || 'Serving')
    setCustomUnitMode(false)
    setKcal(String(item.kcal))
    const meal = normalizeMealOption(item.category)
    setSelectedMeal(meal)
    setCustomCategory(meal ? '' : item.category.trim())
    setSelectedBaseline({
      name: item.name,
      quantity: item.quantity,
      kcal: item.kcal,
      unit: item.unit || 'Serving',
    })
    setValidationError('')
    setDirty(true)
  }

  const parsedQty = Number(quantity)
  const parsedKcal = Number(kcal)
  const showScaleHint =
    selectedBaseline !== null &&
    selectedBaseline.name.toLowerCase() === name.trim().toLowerCase() &&
    selectedBaseline.quantity > 0 &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    parsedQty !== selectedBaseline.quantity &&
    Number.isFinite(parsedKcal) &&
    parsedKcal === selectedBaseline.kcal

  const scaledKcal =
    showScaleHint && selectedBaseline
      ? Math.round((selectedBaseline.kcal / selectedBaseline.quantity) * parsedQty)
      : null

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submittingRef.current || busy) return

    const trimmedName = name.trim()
    const trimmedUnit = unit.trim() || 'Serving'
    const resolvedCategory = selectedMeal ?? customCategory.trim()

    if (!trimmedName) {
      setValidationError('Enter a food name.')
      nameRef.current?.focus()
      return
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setValidationError('Quantity must be greater than 0.')
      quantityRef.current?.focus()
      return
    }
    if (kcal.trim() === '' || !Number.isFinite(parsedKcal) || parsedKcal < 0) {
      setValidationError('Total calories must be 0 or greater.')
      kcalRef.current?.focus()
      return
    }

    setValidationError('')
    submittingRef.current = true
    try {
      const ok = await save(
        'nutrition',
        {
          ...existingEntry,
          day: targetDay,
          name: trimmedName,
          quantity: parsedQty,
          unit: trimmedUnit,
          kcal: parsedKcal,
          category: resolvedCategory,
        },
        'meal',
      )
      if (!ok) return

      if (!isEdit && rememberFood) {
        const existingRemembered = rememberedFoods.find(
          (item) => item.name.trim().toLowerCase() === trimmedName.toLowerCase(),
        )
        const rememberedOk = await save(
          'remembered_foods',
          {
            ...existingRemembered,
            day: targetDay,
            name: trimmedName,
            quantity: parsedQty,
            unit: trimmedUnit,
            kcal: parsedKcal,
            category: resolvedCategory,
          },
          'meal',
        )
        if (!rememberedOk) return
      }

      allowNextNavigation()
      setDirty(false)
      navigate(backTo, { replace: true })
    } finally {
      submittingRef.current = false
    }
  }

  function handleMealToggle(meal: MealOption) {
    setDirty(true)
    setSelectedMeal((prev) => (prev === meal ? null : meal))
    if (selectedMeal !== meal) {
      setCustomCategory('')
    }
  }

  const hasExactMatch = suggestions.matches.some(
    (m) => m.name.toLowerCase() === name.trim().toLowerCase(),
  )

  return (
    <>
      <FormPage
        title={isEdit ? 'Edit food' : 'Add food'}
        backTo={backTo}
        introTitle={isEdit ? undefined : 'Fuel your day.'}
        introDescription={
          isEdit
            ? 'Update the details for this food entry.'
            : 'Good things start with what you put in.'
        }
      >
      <FormContainer dirty={dirty} onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="food-name-input">Food name</label>
          <div className="add-food-search-wrap">
            <MagnifyingGlass size={18} className="add-food-search-icon" aria-hidden="true" />
            <input
              ref={nameRef}
              id="food-name-input"
              name="name"
              type="text"
              required
              autoComplete="off"
              maxLength={500}
              placeholder="Search or enter food"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setValidationError('')
                setDirty(true)
              }}
            />
          </div>
          {name.trim() && !hasExactMatch && (
            <small className="form-hint">
              New entry: <strong>{name.trim()}</strong>
            </small>
          )}
        </div>

        {!isEdit && suggestions.matches.length > 0 && (
          <div className="add-food-suggestions" aria-label="Food suggestions">
            <small className="form-section-label">
              {name.trim() ? 'Matching foods' : 'Recently logged'}
            </small>
            <div className="add-food-chips">
              {suggestions.matches.map((item) => {
                const isSelected =
                  selectedBaseline?.name.toLowerCase() === item.name.toLowerCase() &&
                  name.trim().toLowerCase() === item.name.toLowerCase()
                return (
                  <button
                    key={`${item.source}-${item.name.toLowerCase()}`}
                    type="button"
                    className={`add-food-chip${isSelected ? ' is-selected' : ''}`}
                    onClick={() => applySuggestion(item)}
                  >
                    <span>{item.name}</span>
                    {item.source === 'remembered' && (
                      <span className="add-food-chip-tag" aria-label="Remembered">
                        Saved
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="add-food-metrics-grid">
          <label className="form-field" htmlFor="food-quantity-input">
            Quantity
            <input
              ref={quantityRef}
              id="food-quantity-input"
              name="quantity"
              type="number"
              inputMode="decimal"
              min={0.01}
              max={999999}
              step="0.01"
              required
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setValidationError('')
                setDirty(true)
              }}
            />
          </label>

          <div className="form-field">
            <Select
              label="Unit"
              value={customUnitMode ? CUSTOM_UNIT_VALUE : unit}
              options={unitOptions}
              searchable
              onChange={(next) => {
                setDirty(true)
                if (next === CUSTOM_UNIT_VALUE) {
                  setCustomUnitMode(true)
                  setUnit('')
                } else {
                  setCustomUnitMode(false)
                  setUnit(next)
                }
              }}
            />
            {customUnitMode && (
              <input
                type="text"
                aria-label="Custom unit"
                placeholder="Enter custom unit (e.g. Scoop)"
                maxLength={40}
                value={unit}
                onChange={(e) => {
                  setUnit(e.target.value)
                  setDirty(true)
                }}
              />
            )}
          </div>

          <div className="form-field add-food-calories-field">
            <label htmlFor="food-kcal-input">Total calories</label>
            <div className="add-food-kcal-row">
              <input
                ref={kcalRef}
                id="food-kcal-input"
                name="kcal"
                type="number"
                inputMode="decimal"
                min={0}
                max={999999}
                step="1"
                required
                placeholder="0"
                value={kcal}
                onChange={(e) => {
                  setKcal(e.target.value)
                  setValidationError('')
                  setDirty(true)
                }}
              />
              <span className="add-food-kcal-suffix" aria-hidden="true">
                kcal
              </span>
            </div>
            <small className="form-hint">For the entire quantity you&apos;re logging.</small>
            {scaledKcal !== null && selectedBaseline && (
              <button
                type="button"
                className="add-food-scale-hint"
                onClick={() => {
                  setKcal(String(scaledKcal))
                  setDirty(true)
                }}
              >
                Update to {scaledKcal} kcal for {parsedQty} {unit || selectedBaseline.unit}
              </button>
            )}
          </div>
        </div>

        <div className="form-field">
          <span className="form-section-label">Meal</span>
          <div className="add-food-meals" role="group" aria-label="Meal selection">
            {MEAL_OPTIONS.map((meal) => {
              const Icon = MEAL_ICONS[meal]
              const active = selectedMeal === meal
              return (
                <button
                  key={meal}
                  type="button"
                  className={`add-food-meal-tile${active ? ' is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleMealToggle(meal)}
                >
                  <Icon size={20} weight={active ? 'fill' : 'duotone'} aria-hidden="true" />
                  <span>{meal}</span>
                </button>
              )
            })}
          </div>
        </div>

        <Disclosure variant="subtle" title="Custom category (optional)">
          <div className="add-food-custom-cat">
            <input
              type="text"
              aria-label="Custom category"
              placeholder="e.g. Pre-workout, Homemade"
              maxLength={60}
              value={customCategory}
              onChange={(e) => {
                setCustomCategory(e.target.value)
                if (e.target.value.trim()) setSelectedMeal(null)
                setDirty(true)
              }}
            />
            {customCategorySuggestions.length > 0 && (
              <div className="add-food-chips">
                {customCategorySuggestions.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`add-food-chip${customCategory.toLowerCase() === cat.toLowerCase() ? ' is-selected' : ''}`}
                    onClick={() => {
                      setCustomCategory(cat)
                      setSelectedMeal(null)
                      setDirty(true)
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Disclosure>

        {!isEdit && (
          <label className="add-food-remember">
            <input
              type="checkbox"
              className="sr-only"
              checked={rememberFood}
              onChange={(e) => {
                setRememberFood(e.target.checked)
                setDirty(true)
              }}
            />
            <span className={`add-food-check${rememberFood ? ' is-checked' : ''}`} aria-hidden="true">
              {rememberFood && <Check size={14} weight="bold" />}
            </span>
            <span>Remember this food for next time</span>
          </label>
        )}

        <FormError message={validationError} />

        <FormActions
          primaryLabel={isEdit ? 'Save changes' : 'Log food'}
          busy={busy}
          cancelTo={backTo}
        />
      </FormContainer>
    </FormPage>

    <UnsavedChangesDialog
      open={confirmOpen}
      onKeepEditing={keepEditing}
      onDiscard={() => discardAndLeave(backTo)}
    />
  </>
  )
}
