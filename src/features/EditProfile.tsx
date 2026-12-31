import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowLeft,
  Camera,
  DeviceMobile,
  Drop,
  Flame,
  Ruler,
  Scales,
  Target,
  Trash,
  User,
  WarningCircle,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useFit } from '../app/context'
import {
  processAvatarFile,
  useStoredAvatar,
  writeStoredAvatar,
} from '../shared/avatar'
import { extractIndiaDigits, normalizeIndiaMobile } from '../shared/phone'
import { SkeletonAvatar, SkeletonStatus } from '../shared/Skeleton'
import { Button, ProfileAvatar, Sheet } from '../shared/ui'
import type { Profile as ProfileModel } from '../shared/model'

type ProfileDraft = {
  name: string
  objective: string
  mobile: string
  height: string
  target: string
  water: string
  calories: string
}

function draftFromProfile(p: ProfileModel): ProfileDraft {
  return {
    name: p.name,
    objective: p.objective,
    mobile: extractIndiaDigits(p.mobile_number),
    height: String(p.height),
    target: p.target ? String(p.target) : '',
    water: String(p.water),
    calories: String(p.calories),
  }
}

function placeCursorAtEnd(el: HTMLInputElement) {
  requestAnimationFrame(() => {
    if (document.activeElement === el) {
      const len = el.value.length
      try {
        el.setSelectionRange(len, len)
      } catch {
        /* ignore for input types without selection range support */
      }
    }
  })
}

function ProfileInputField({
  label,
  unitHint,
  unit,
  icon,
  name,
  numericMode,
  variant = 'info',
  value,
  onChange,
  maxLength = 80,
  required = true,
  placeholder,
}: {
  label: string
  unitHint?: string
  unit?: string
  icon: ReactNode
  name: string
  numericMode?: 'decimal' | 'integer'
  variant?: 'info' | 'goal'
  value: string
  onChange: (value: string) => void
  maxLength?: number
  required?: boolean
  placeholder?: string
}) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const isGoal = variant === 'goal'
  return (
    <div
      className={isGoal ? 'edit-profile-row edit-profile-row--goal' : 'edit-profile-row'}
      onClick={(e) => {
        const target = e.target as HTMLElement
        if (target === inputRef.current || target.closest('label')) return
        inputRef.current?.focus()
      }}
    >
      <div className="edit-profile-row-label">
        <span className="edit-profile-row-icon" aria-hidden="true">
          {icon}
        </span>
        <label htmlFor={id} className="edit-profile-label">
          {label}
          {unitHint ? (
            <>
              {' '}
              <span className="sr-only">({unitHint})</span>
            </>
          ) : null}
        </label>
      </div>
      <div className="edit-profile-value-wrap">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          className={isGoal ? 'edit-profile-input edit-profile-input--goal' : 'edit-profile-input'}
          inputMode={
            numericMode === 'integer'
              ? 'numeric'
              : numericMode === 'decimal'
                ? 'decimal'
                : undefined
          }
          pattern={numericMode === 'integer' ? '[0-9]*' : undefined}
          maxLength={numericMode ? 12 : maxLength}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onFocus={(e) => placeCursorAtEnd(e.currentTarget)}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit && (
          <span className="edit-profile-unit" aria-hidden="true">
            {unit}
          </span>
        )}
      </div>
    </div>
  )
}

export default function EditProfile() {
  const { data, p, busy, save, notice } = useFit()
  const navigate = useNavigate()
  const userId = data.profiles[0]?.user_id
  const savedAvatar = useStoredAvatar(userId)

  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(p))
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>(undefined)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [pendingNavTo, setPendingNavTo] = useState<string | null>(null)
  const mobileId = useId()
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const submitGuard = useRef(false)

  const baseline = draftFromProfile(p)
  const fieldsDirty =
    draft.name !== baseline.name ||
    draft.objective !== baseline.objective ||
    draft.mobile !== baseline.mobile ||
    draft.height !== baseline.height ||
    draft.target !== baseline.target ||
    draft.water !== baseline.water ||
    draft.calories !== baseline.calories

  const activeAvatar = avatarDraft !== undefined ? avatarDraft : savedAvatar
  const avatarDirty = avatarDraft !== undefined && avatarDraft !== savedAvatar
  const isDirty = fieldsDirty || avatarDirty
  const isSaving = busy || submitting
  const reduceMotion =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    const onNavClick = (e: MouseEvent) => {
      if (isSaving) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      const anchor = (e.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      const inShellNav = Boolean(anchor.closest('.app-sidebar, .bottom-nav'))
      if (!inShellNav) return
      const targetPath = anchor.getAttribute('href')
      if (!targetPath || targetPath === '/profile/edit') return
      e.preventDefault()
      e.stopPropagation()
      setPendingNavTo(targetPath)
      setConfirmDiscard(true)
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onNavClick, { capture: true })
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onNavClick, { capture: true })
    }
  }, [isDirty, isSaving])

  function updateField(field: keyof ProfileDraft, value: string) {
    setFormError('')
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  function requestLeave(targetPath = '/profile') {
    if (isSaving) return
    if (isDirty) {
      setPendingNavTo(targetPath)
      setConfirmDiscard(true)
    } else {
      navigate(targetPath)
    }
  }

  function handleDiscardChanges() {
    const destination = pendingNavTo ?? '/profile'
    setDraft(draftFromProfile(p))
    setAvatarDraft(undefined)
    setFormError('')
    setPhotoError('')
    setConfirmDiscard(false)
    setPendingNavTo(null)
    navigate(destination)
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    setPhotoBusy(true)
    try {
      const cropped = await processAvatarFile(file)
      setAvatarDraft(cropped)
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Couldn’t process the selected image.')
    } finally {
      setPhotoBusy(false)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSaving || submitGuard.current || !isDirty) return

    const trimmedName = draft.name.trim()
    const trimmedMobile = draft.mobile.trim()
    const height = Number(draft.height)
    const target = draft.target.trim() ? Number(draft.target) : 0
    const water = Number(draft.water)
    const calories = Number(draft.calories)

    if (!trimmedName) {
      setFormError('Display name is required.')
      return
    }
    let normalizedMobile: string | null = null
    if (trimmedMobile) {
      const mobileResult = normalizeIndiaMobile(trimmedMobile)
      if (!mobileResult.ok) {
        setFormError(mobileResult.error)
        return
      }
      normalizedMobile = mobileResult.e164
    }
    if (!Number.isFinite(height) || height <= 0) {
      setFormError('Enter a valid height in cm.')
      return
    }
    if (draft.target.trim() && (!Number.isFinite(target) || target < 0)) {
      setFormError('Enter a valid target weight in kg.')
      return
    }
    if (!Number.isFinite(water) || water < 1) {
      setFormError('Enter a daily water goal of at least 1 ml.')
      return
    }
    if (!Number.isFinite(calories) || calories < 1) {
      setFormError('Enter a daily calorie goal of at least 1 kcal.')
      return
    }

    submitGuard.current = true
    setSubmitting(true)
    setFormError('')

    try {
      let ok = true
      if (fieldsDirty) {
        const nextProfile: ProfileModel = {
          ...p,
          name: trimmedName,
          objective: draft.objective.trim(),
          mobile_number: normalizedMobile,
          height,
          target,
          water,
          calories,
        }
        ok = await save('profiles', nextProfile)
      }

      if (ok && avatarDirty) {
        writeStoredAvatar(userId, avatarDraft ?? null)
        if (!fieldsDirty) {
          notice(avatarDraft ? 'Profile photo updated.' : 'Profile photo removed.')
        }
      }

      if (ok) {
        navigate('/profile', { replace: true })
      } else {
        setFormError('Couldn’t save your changes. Your edits are preserved — retry.')
      }
    } finally {
      submitGuard.current = false
      setSubmitting(false)
    }
  }

  const displayName = draft.name.trim() || p.name.trim() || 'Fitreak'

  return (
    <>
      <header>
        <Link
          className="icon"
          aria-label="Back"
          to="/profile"
          onClick={(e) => {
            if (isDirty || isSaving) {
              e.preventDefault()
              requestLeave('/profile')
            }
          }}
        >
          <ArrowLeft size={20} weight="bold" />
        </Link>
        <h1>Edit profile</h1>
      </header>

      <div className="profile-page edit-profile-page">
        <form className="profile-form" onSubmit={handleSubmit} noValidate>
          <section className="profile-avatar-editor" aria-label="Profile photo">
            <div className="profile-avatar-preview-wrap" aria-busy={photoBusy || undefined}>
              {photoBusy ? (
                <>
                  <SkeletonStatus label="Processing profile photo" />
                  <SkeletonAvatar size={128} />
                </>
              ) : (
                <ProfileAvatar name={displayName} src={activeAvatar} variant="profile" />
              )}
              <button
                type="button"
                className="profile-avatar-camera-btn"
                aria-label={activeAvatar ? 'Replace photo' : 'Choose photo'}
                disabled={photoBusy || isSaving}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={18} weight="regular" aria-hidden="true" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Select profile photo"
              onChange={handlePhotoSelected}
            />

            <div className="profile-avatar-editor-copy">
              <strong>Change profile photo</strong>
              <span>Choose a photo or remove the current picture</span>
            </div>

            {activeAvatar && (
              <button
                type="button"
                className="profile-avatar-remove-btn"
                disabled={photoBusy || isSaving}
                onClick={() => {
                  setPhotoError('')
                  setAvatarDraft(null)
                }}
              >
                <Trash size={15} weight="bold" aria-hidden="true" />
                <span>Remove photo</span>
              </button>
            )}

            {photoError && (
              <p className="profile-form-error" role="alert">
                <WarningCircle size={16} weight="bold" aria-hidden="true" />
                <span>{photoError}</span>
              </p>
            )}
          </section>

          <div className="edit-profile-sections">
            <section className="settings-section" aria-label="Personal information">
              <div className="profile-section-header">
                <User size={15} weight="bold" aria-hidden="true" />
                <h2 className="settings-heading">Personal information</h2>
              </div>
              <div className="settings-card edit-profile-card">
                <ProfileInputField
                  label="Display name"
                  icon={<User size={18} weight="regular" />}
                  name="name"
                  placeholder="Your name"
                  value={draft.name}
                  onChange={(val) => updateField('name', val)}
                />
                <ProfileInputField
                  label="Personal objective"
                  icon={<Target size={18} weight="regular" />}
                  name="objective"
                  placeholder="Add an objective"
                  required={false}
                  value={draft.objective}
                  onChange={(val) => updateField('objective', val)}
                />
                <div
                  className="edit-profile-row edit-profile-row--mobile"
                  onClick={(e) => {
                    const target = e.target as HTMLElement
                    if (target === mobileInputRef.current || target.closest('label')) {
                      return
                    }
                    mobileInputRef.current?.focus()
                  }}
                >
                  <div className="edit-profile-row-label">
                    <span className="edit-profile-row-icon" aria-hidden="true">
                      <DeviceMobile size={18} weight="regular" />
                    </span>
                    <label htmlFor={mobileId} className="edit-profile-label">
                      Mobile number <span className="sr-only">(+91)</span>
                    </label>
                  </div>
                  <div className="edit-profile-mobile-wrap">
                    <span className="edit-profile-dial-prefix" aria-hidden="true">
                      +91
                    </span>
                    <input
                      ref={mobileInputRef}
                      id={mobileId}
                      name="mobile_number"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="tel-national"
                      maxLength={16}
                      className="edit-profile-input edit-profile-input--mobile"
                      placeholder="98765 43210"
                      value={draft.mobile}
                      onFocus={(e) => placeCursorAtEnd(e.currentTarget)}
                      onChange={(e) => updateField('mobile', e.target.value)}
                    />
                  </div>
                </div>
                <ProfileInputField
                  label="Height"
                  unitHint="cm"
                  unit="cm"
                  numericMode="decimal"
                  icon={<Ruler size={18} weight="regular" />}
                  name="height"
                  value={draft.height}
                  onChange={(val) => updateField('height', val)}
                />
              </div>
            </section>

            <section className="settings-section" aria-label="Fitness goals">
              <div className="profile-section-header">
                <Target size={15} weight="bold" aria-hidden="true" />
                <h2 className="settings-heading">Fitness goals</h2>
              </div>
              <div className="settings-card edit-profile-card">
                <ProfileInputField
                  label="Target weight"
                  unitHint="kg, optional"
                  unit="kg"
                  numericMode="decimal"
                  variant="goal"
                  icon={<Scales size={18} weight="regular" />}
                  required={false}
                  name="target"
                  placeholder="—"
                  value={draft.target}
                  onChange={(val) => updateField('target', val)}
                />
                <ProfileInputField
                  label="Daily water goal"
                  unitHint="ml"
                  unit="ml"
                  numericMode="integer"
                  variant="goal"
                  icon={<Drop size={18} weight="regular" />}
                  name="water"
                  value={draft.water}
                  onChange={(val) => updateField('water', val)}
                />
                <ProfileInputField
                  label="Daily calorie goal"
                  unitHint="kcal"
                  unit="kcal"
                  numericMode="integer"
                  variant="goal"
                  icon={<Flame size={18} weight="regular" />}
                  name="calories"
                  value={draft.calories}
                  onChange={(val) => updateField('calories', val)}
                />
              </div>
            </section>
          </div>

          {formError && (
            <p className="profile-form-error" role="alert">
              <WarningCircle size={16} weight="bold" aria-hidden="true" />
              <span>{formError}</span>
            </p>
          )}

          <div className="profile-action-slot">
            <AnimatePresence initial={false}>
              {isDirty && (
                <motion.div
                  key="edit-profile-actions"
                  className="profile-save-bar"
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
                  }
                >
                  <Button
                    type="button"
                    className="profile-cancel-btn"
                    disabled={isSaving || photoBusy}
                    onClick={() => requestLeave('/profile')}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="primary profile-save-btn"
                    disabled={isSaving || photoBusy}
                  >
                    {isSaving ? 'Saving…' : 'Save changes'}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>

      {confirmDiscard && (
        <Sheet
          title="Discard unsaved changes?"
          close={() => {
            setConfirmDiscard(false)
            setPendingNavTo(null)
          }}
        >
          <p>Your profile edits haven’t been saved yet.</p>
          <div className="actions">
            <Button
              type="button"
              onClick={() => {
                setConfirmDiscard(false)
                setPendingNavTo(null)
              }}
            >
              Continue editing
            </Button>
            <Button type="button" className="primary" onClick={handleDiscardChanges}>
              Discard changes
            </Button>
          </div>
        </Sheet>
      )}
    </>
  )
}
