import { useContext, useState, type ComponentProps } from 'react'
import { Context } from '../app/context'
import { useStoredAvatar } from './avatar'

export type ProfileAvatarVariant = 'header' | 'sidebar' | 'profile'

export interface ProfileAvatarProps extends Omit<ComponentProps<'span'>, 'children'> {
  name: string
  variant?: ProfileAvatarVariant
  src?: string | null
}

function getProfileInitials(name: string, maxLetters: 1 | 2 = 2): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'F'
  if (maxLetters === 1 || parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase()
  }
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase()
}

/** Shared profile avatar supporting a circular photo with theme-colored initials fallback. */
export function ProfileAvatar({
  name,
  variant = 'header',
  src,
  className,
  ...props
}: ProfileAvatarProps) {
  const ctx = useContext(Context)
  const userId = ctx?.data.profiles[0]?.user_id
  const storedSrc = useStoredAvatar(userId)
  const resolvedSrc = src !== undefined ? src : storedSrc
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  const showPhoto = Boolean(resolvedSrc && failedSrc !== resolvedSrc)
  const maxLetters = variant === 'profile' ? 2 : 1
  const initials = getProfileInitials(name, maxLetters)
  const classes = [
    'profile-avatar-badge',
    `profile-avatar-${variant}`,
    variant === 'sidebar' ? 'sidebar-avatar' : '',
    variant === 'profile' ? 'profile-avatar' : '',
    showPhoto ? 'has-photo' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} aria-hidden="true" {...props}>
      {showPhoto ? (
        <img
          src={resolvedSrc ?? undefined}
          alt=""
          className="profile-avatar-img"
          onError={() => setFailedSrc(resolvedSrc ?? null)}
        />
      ) : (
        initials
      )}
    </span>
  )
}
