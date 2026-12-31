import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, Target, User } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Button, Field, Num, Sheet } from '../shared/ui'
import type { Profile as ProfileModel } from '../shared/model'

type ProfileDraft = {
  name: string
  objective: string
  height: string
  target: string
  water: string
  calories: string
}

function draftFromProfile(p: ProfileModel): ProfileDraft {
  return {
    name: p.name,
    objective: p.objective,
    height: String(p.height),
    target: p.target ? String(p.target) : '',
    water: String(p.water),
    calories: String(p.calories),
  }
}

export default function EditProfile() {
  const { p, busy, save } = useFit()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(p))
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const baseline = draftFromProfile(p)
  const isDirty =
    draft.name !== baseline.name ||
    draft.objective !== baseline.objective ||
    draft.height !== baseline.height ||
    draft.target !== baseline.target ||
    draft.water !== baseline.water ||
    draft.calories !== baseline.calories

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  function updateField(field: keyof ProfileDraft, value: string) {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || !isDirty) return
    const nextProfile: ProfileModel = {
      ...p,
      name: draft.name.trim(),
      objective: draft.objective.trim(),
      height: Number(draft.height),
      target: draft.target.trim() ? Number(draft.target) : 0,
      water: Number(draft.water),
      calories: Number(draft.calories),
    }
    const ok = await save('profiles', nextProfile)
    if (ok) {
      navigate('/profile', { replace: true })
    }
  }

  return (
    <>
      <header>
        <Link
          className="icon"
          aria-label="Back"
          to="/profile"
          onClick={(e) => {
            if (isDirty) {
              e.preventDefault()
              setConfirmDiscard(true)
            }
          }}
        >
          <ArrowLeft size={20} weight="bold" />
        </Link>
        <h1>Edit profile</h1>
      </header>

      <div className="profile-page">
        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="profile-form-grid">
            <section className="settings-section" aria-label="Personal information">
              <div className="profile-section-header">
                <User size={15} weight="bold" aria-hidden="true" />
                <h2 className="settings-heading">Personal information</h2>
              </div>
              <div className="settings-card profile-card">
                <Field
                  label="Display name"
                  name="name"
                  value={draft.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
                <Field
                  label="Personal objective"
                  name="objective"
                  value={draft.objective}
                  onChange={(e) => updateField('objective', e.target.value)}
                />
                <Num
                  label="Height (cm)"
                  name="height"
                  value={draft.height}
                  onChange={(e) => updateField('height', e.target.value)}
                />
              </div>
            </section>

            <section className="settings-section" aria-label="Fitness goals">
              <div className="profile-section-header">
                <Target size={15} weight="bold" aria-hidden="true" />
                <h2 className="settings-heading">Fitness goals</h2>
              </div>
              <div className="settings-card profile-card">
                <Num
                  label="Target weight (kg, optional)"
                  required={false}
                  name="target"
                  value={draft.target}
                  onChange={(e) => updateField('target', e.target.value)}
                />
                <Num
                  label="Daily water goal (ml)"
                  step={1}
                  min={1}
                  name="water"
                  value={draft.water}
                  onChange={(e) => updateField('water', e.target.value)}
                />
                <Num
                  label="Daily calorie goal (kcal)"
                  step={1}
                  min={1}
                  name="calories"
                  value={draft.calories}
                  onChange={(e) => updateField('calories', e.target.value)}
                />
              </div>
            </section>
          </div>

          {isDirty && (
            <div className="profile-save-bar">
              <Button type="submit" className="primary profile-save-btn">
                {busy ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          )}
        </form>
      </div>

      {confirmDiscard && (
        <Sheet title="Discard unsaved changes?" close={() => setConfirmDiscard(false)}>
          <p>Your profile edits haven’t been saved yet.</p>
          <div className="actions">
            <Button type="button" onClick={() => setConfirmDiscard(false)}>
              Keep editing
            </Button>
            <Button
              type="button"
              className="primary"
              onClick={() => {
                setConfirmDiscard(false)
                navigate('/profile')
              }}
            >
              Discard changes
            </Button>
          </div>
        </Sheet>
      )}
    </>
  )
}
