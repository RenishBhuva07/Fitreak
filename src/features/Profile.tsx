import { Link } from 'react-router'
import {
  CalendarBlank,
  DeviceMobile,
  Drop,
  EnvelopeSimple,
  Flame,
  LockSimple,
  PencilSimple,
  Ruler,
  Scales,
  Target,
  User,
} from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { useAuthUser } from '../shared/authUser'
import { formatPhoneDisplay } from '../shared/phone'
import { SkeletonStatus, SkeletonText } from '../shared/Skeleton'
import { Header, ProfileAvatar } from '../shared/ui'

function formatMemberSince(createdAt?: string, day?: string): string {
  const source = createdAt || (day ? `${day}T12:00:00Z` : '')
  if (!source) return 'Not available'
  const date = new Date(source)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return date.toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function Profile() {
  const { data, p } = useFit()
  const displayName = p.name.trim() || 'Fitreak'
  const profileRow = data.profiles[0]
  const memberSince = formatMemberSince(profileRow?.created_at, profileRow?.day)
  const { status, email, refresh } = useAuthUser(profileRow?.user_id)
  const formattedMobile = formatPhoneDisplay(p.mobile_number)

  const watermarkLength = displayName.length
  const watermarkSize =
    watermarkLength > 14
      ? 'clamp(52px, 14vw, 96px)'
      : watermarkLength > 9
        ? 'clamp(64px, 17vw, 118px)'
        : 'clamp(78px, 22vw, 148px)'

  const isEmailLoading = status === 'loading'
  const isEmailError = status === 'error' && !email

  return (
    <>
      <Header title="Profile" to="/today">
        <Link
          to="/profile/edit"
          className="icon profile-header-edit"
          aria-label="Edit profile"
        >
          <PencilSimple size={20} weight="bold" aria-hidden="true" />
        </Link>
      </Header>

      <div className="profile-page">
        <section className="profile-hero" aria-label="Profile summary">
          <span
            className="profile-hero-watermark"
            aria-hidden="true"
            style={{ fontSize: watermarkSize }}
          >
            {displayName.toUpperCase()}
          </span>

          <div className="profile-hero-avatar">
            <ProfileAvatar name={displayName} variant="profile" />
          </div>

          <div className="profile-hero-meta">
            <h2 className="profile-display-name">{displayName}</h2>
            {p.objective && <p className="profile-objective-subtitle">{p.objective}</p>}
          </div>
        </section>

        <section className="settings-section" aria-label="Personal information">
          <div className="profile-section-header">
            <User size={15} weight="bold" aria-hidden="true" />
            <h2 className="settings-heading">Personal information</h2>
          </div>
          <div className="settings-card settings-group">
            <div className="profile-info-row profile-info-row-action">
              <span className="settings-row-icon" aria-hidden="true">
                <EnvelopeSimple size={18} />
              </span>
              <div className="profile-info-content" aria-busy={isEmailLoading || undefined}>
                <small>Email</small>
                {isEmailLoading ? (
                  <>
                    <SkeletonStatus label="Loading account email" />
                    <SkeletonText width={180} height={16} className="profile-email-skeleton" />
                  </>
                ) : isEmailError ? (
                  <strong className="profile-email-error-text">Couldn’t load email</strong>
                ) : (
                  <strong>{email || 'Not available'}</strong>
                )}
              </div>
              {isEmailError ? (
                <button
                  type="button"
                  className="profile-inline-action"
                  onClick={() => {
                    void refresh()
                  }}
                >
                  <span>Retry</span>
                </button>
              ) : (
                <span
                  className="profile-email-lock"
                  title="Account email cannot be changed"
                >
                  <LockSimple size={16} weight="bold" aria-hidden="true" />
                  <span className="sr-only">Email locked</span>
                </span>
              )}
            </div>
            <div className="profile-info-row">
              <span className="settings-row-icon" aria-hidden="true">
                <DeviceMobile size={18} />
              </span>
              <div className="profile-info-content">
                <small>Mobile number</small>
                {formattedMobile ? (
                  <strong>{formattedMobile}</strong>
                ) : (
                  <strong className="profile-info-empty">Not added</strong>
                )}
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
            <div className="profile-info-row">
              <span className="settings-row-icon" aria-hidden="true">
                <CalendarBlank size={18} />
              </span>
              <div className="profile-info-content">
                <small>Member since</small>
                <strong>{memberSince}</strong>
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
