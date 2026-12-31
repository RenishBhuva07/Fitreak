export function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : ''
  const msg = raw.toLowerCase()
  if (msg.includes('invalid login credentials')) return 'Incorrect email or password.'
  if (msg.includes('email not confirmed'))
    return 'Confirm your email address using the link sent to your inbox before signing in.'
  if (msg.includes('user already registered'))
    return 'An account with this email already exists. Try signing in or resetting your password.'
  if (msg.includes('password should be at least') || msg.includes('weak password'))
    return 'Use a password with at least 8 characters.'
  if (msg.includes('rate limit') || msg.includes('too many requests'))
    return 'Too many attempts. Wait a moment and try again.'
  if (msg.includes('expired') || msg.includes('otp') || msg.includes('invalid'))
    return 'This link is invalid or has expired. Request a new one below.'
  return 'Couldn’t complete this request. Check your details and connection, then retry.'
}
