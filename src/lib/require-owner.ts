import { createMiddleware } from '@tanstack/react-start'

import { getOwner } from './catalog.server'

/**
 * Server-function middleware for owner-only Studio operations. Cross-site calls
 * are already refused by TanStack Start's server function handler, so only the
 * owner check is needed here.
 */
export const requireOwner = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const owner = await getOwner()
    if (!owner) throw new Error('Sign in to the Studio to do that.')
    return next({ context: { owner } })
  },
)
