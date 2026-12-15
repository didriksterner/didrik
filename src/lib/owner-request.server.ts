import { getOwner } from './catalog.server'

/** Server-only. Used by raw HTTP server routes, never by browser code. */

/**
 * Checks a raw HTTP request (server routes) for the owner session. By default
 * the request must carry the `x-archive-request` header, which browsers won't
 * send cross-site without a CORS preflight this app never approves. Plain
 * download links can't set headers, so read-only routes may skip it.
 */
export async function ownerFromRequest(
  request: Request,
  { requireHeader = true }: { requireHeader?: boolean } = {},
) {
  if (requireHeader && request.headers.get('x-archive-request') !== '1')
    return null
  const origin = request.headers.get('origin')
  if (origin) {
    const host = new URL(origin).host
    const allowed = [
      new URL(request.url).host,
      request.headers.get('x-forwarded-host'),
      request.headers.get('host'),
    ]
    if (!allowed.includes(host)) return null
  }
  return getOwner()
}
