import type { ComponentProps } from 'react'

export type ProfileAvatarVariant = 'header' | 'sidebar' | 'profile'

export interface ProfileAvatarProps extends Omit<ComponentProps<'span'>, 'children'> {
  name: string
  variant?: ProfileAvatarVariant
}

function getProfileInitials(name: string, maxLetters: 1 | 2 = 2): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'F'
  if (maxLetters === 1 || parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase()
  }
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase()
}

/** Shared profile initials avatar using active theme --accent-fill and high-contrast ink. */
export function ProfileAvatar({
  name,
  variant = 'header',
  className,
  ...props
}: ProfileAvatarProps) {
  const maxLetters = variant === 'profile' ? 2 : 1
  const initials = getProfileInitials(name, maxLetters)
  const classes = [
    'profile-avatar-badge',
    `profile-avatar-${variant}`,
    variant === 'sidebar' ? 'sidebar-avatar' : '',
    variant === 'profile' ? 'profile-avatar' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} aria-hidden="true" {...props}>
      {initials}
    </span>
  )
}
