import { AuthError, MissingIdentityError } from '@netlify/identity'

/** Turns an Identity error into a sentence that's safe to show. */
export function authMessage(
  error: unknown,
  action: 'signin' | 'signup' | 'password' | 'recovery',
): string {
  if (error instanceof MissingIdentityError) {
    return 'Sign-in isn’t available on this copy of the site. Use the deployed site instead.'
  }
  if (error instanceof AuthError) {
    if (error.status === 429)
      return 'Too many attempts. Wait a few minutes and try again.'
    if (action === 'signin' && (error.status === 400 || error.status === 401))
      return 'We couldn’t sign you in. Check your email and password, and confirm your email address if you haven’t yet.'
    if (action === 'signup' && (error.status === 401 || error.status === 403))
      return 'This Studio already belongs to another account.'
    if (error.status === 422) return error.message
  }
  if (action === 'recovery')
    return 'We couldn’t send a reset email. Check the address and try again.'
  return 'Something went wrong. Please try again.'
}
