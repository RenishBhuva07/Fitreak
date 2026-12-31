import { Link } from 'react-router'
import { Drop, Flame, PencilSimple, Ruler, Scales, Target, User } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Header, ProfileAvatar } from '../shared/ui'

export default function Profile() {
  const { p } = useFit()
  const displayName = p.name.trim() || 'Fitreak'

  return (
    <>
      <Header title="Profile" to="/today" />

      <div className="profile-page">
        <section className="settings-card profile-header-card" aria-label="Profile summary">
          <ProfileAvatar name={displayName} variant="profile" />
          <div className="profile-header-meta">
            <h2 className="profile-display-name">{displayName}</h2>
            {p.objective && <p className="profile-objective-subtitle">{p.objective}</p>}
          </div>
          <Link to="/profile/edit" className="button primary profile-edit-btn">
            <PencilSimple size={16} weight="bold" aria-hidden="true" />
            <span>Edit profile</span>
          </Link>
        </section>

        <section className="settings-section" aria-label="Personal information">
          <div className="profile-section-header">
            <User size={15} weight="bold" aria-hidden="true" />
            <h2 className="settings-heading">Personal information</h2>
          </div>
          <div className="settings-card settings-group">
            <div className="profile-info-row">
              <span className="settings-row-icon" aria-hidden="true">
                <User size={18} />
              </span>
              <div className="profile-info-content">
                <small>Display name</small>
                <strong>{displayName}</strong>
              </div>
            </div>
            <div className="profile-info-row">
              <span className="settings-row-icon" aria-hidden="true">
                <Target size={18} />
              </span>
              <div className="profile-info-content">
                <small>Personal objective</small>
                <strong>{p.objective || 'Not set'}</strong>
              </div>
            </div>
            <div className="profile-info-row">
              <span className="settings-row-icon" aria-hidden="true">
                <Ruler size={18} />
              </span>
              <div className="profile-info-content">
                <small>Height</small>
                <strong>{p.height ? `${p.height} cm` : 'Not set'}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section" aria-label="Fitness goals">
          <div className="profile-section-header">
            <Target size={15} weight="bold" aria-hidden="true" />
            <h2 className="settings-heading">Fitness goals</h2>
          </div>
          <div className="profile-goals-grid">
            <article className="settings-card profile-goal-card">
              <div className="profile-goal-top">
                <span className="profile-goal-icon" aria-hidden="true">
                  <Scales size={18} weight="bold" />
                </span>
                <span className="profile-goal-label">Target weight</span>
              </div>
              <div className="score profile-goal-value">
                {p.target ? (
                  <>
                    {p.target} <small>kg</small>
                  </>
                ) : (
                  <span className="profile-goal-unset">Optional</span>
                )}
              </div>
              <Scales size={52} className="profile-goal-watermark" aria-hidden="true" />
            </article>

            <article className="settings-card profile-goal-card">
              <div className="profile-goal-top">
                <span className="profile-goal-icon" aria-hidden="true">
                  <Drop size={18} weight="bold" />
                </span>
                <span className="profile-goal-label">Daily water goal</span>
              </div>
              <div className="score profile-goal-value">
                {p.water} <small>ml</small>
              </div>
              <Drop size={52} className="profile-goal-watermark" aria-hidden="true" />
            </article>

            <article className="settings-card profile-goal-card">
              <div className="profile-goal-top">
                <span className="profile-goal-icon" aria-hidden="true">
                  <Flame size={18} weight="bold" />
                </span>
                <span className="profile-goal-label">Daily calorie goal</span>
              </div>
              <div className="score profile-goal-value">
                {p.calories} <small>kcal</small>
              </div>
              <Flame size={52} className="profile-goal-watermark" aria-hidden="true" />
            </article>
          </div>
        </section>
      </div>
    </>
  )
}
