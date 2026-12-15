import type {
  UserLoginEvent,
  UserSignupEvent,
  UserValidateEvent,
} from '@netlify/functions'

import { claimOrReadOwner, readOwnerEmail } from '../../src/lib/catalog.server'

/**
 * Keeps the Studio to a single account. The first account to confirm its email
 * address claims the Studio; signups and logins from any other address are
 * refused. A signup with a mistyped address never confirms, so it can't claim.
 */
async function isOwner(email: string | undefined) {
  const normalized = email?.trim().toLowerCase()
  if (!normalized) return false
  return (await claimOrReadOwner(normalized)) === normalized
}

export default {
  async userValidate(event: UserValidateEvent) {
    const owner = await readOwnerEmail()
    const email = event.user.email?.trim().toLowerCase()
    if (owner && owner !== email) return event.deny()
    return undefined
  },
  async userSignup(event: UserSignupEvent) {
    if (!(await isOwner(event.user.email))) return event.deny()
    const roles = new Set([...(event.user.roles ?? []), 'owner'])
    return {
      user: {
        ...event.user,
        appMetadata: { ...event.user.appMetadata, roles: [...roles] },
      },
    }
  },
  async userLogin(event: UserLoginEvent) {
    if (!(await isOwner(event.user.email))) return event.deny()
    return undefined
  },
}
