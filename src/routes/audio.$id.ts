import { createFileRoute } from '@tanstack/react-router'

import { ownerFromRequest } from '@/lib/owner-request.server'
import { DIRECT_DOWNLOAD_BYTES } from '@/lib/upload-limits'
import {
  type UploadRow,
  getUpload,
  isOnPublicProject,
  readRange,
  streamUpload,
} from '@/lib/uploads.server'

/**
 * Streams uploaded recordings to the player.
 *
 * Function responses are size-limited, so every reply carries at most one stored
 * piece (3 MB) as a `206 Partial Content`; browsers' media players then ask for
 * the next range by themselves. Recordings on public projects are public;
 * recordings on drafts, or not yet saved to a project, are owner-only.
 */
async function canListen(row: UploadRow, request: Request) {
  if (await isOnPublicProject(row)) return { owner: false }
  const owner = await ownerFromRequest(request, { requireHeader: false })
  return owner ? { owner: true } : null
}

/** Parses `bytes=a-b`, `bytes=a-` and `bytes=-n`. Null when unreadable. */
function parseRange(header: string, size: number) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m || (m[1] === '' && m[2] === '')) return null
  let start: number
  let end: number
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]))
    end = size - 1
  } else {
    start = Number(m[1])
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
  }
  return start <= end && start < size ? { start, end } : null
}

export const Route = createFileRoute('/audio/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const row = /^[0-9a-f-]{36}$/.test(params.id)
          ? await getUpload(params.id)
          : null
        if (!row || row.purpose !== 'audio' || row.status !== 'ready') {
          return new Response('Not found', { status: 404 })
        }
        const access = await canListen(row, request)
        if (!access) return new Response('Not found', { status: 404 })

        const headers = {
          'Content-Type': row.contentType,
          'Accept-Ranges': 'bytes',
          // Ids never change, but a project can go back to being a draft, so
          // keep copies in the listener's browser only.
          'Cache-Control': access.owner
            ? 'private, no-store'
            : 'private, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        }

        const rangeHeader = request.headers.get('range')
        if (!rangeHeader && row.size <= DIRECT_DOWNLOAD_BYTES) {
          return new Response(streamUpload(row), {
            headers: { ...headers, 'Content-Length': String(row.size) },
          })
        }
        const range = rangeHeader
          ? parseRange(rangeHeader, row.size)
          : { start: 0, end: row.size - 1 }
        if (!range) {
          return new Response(null, {
            status: 416,
            headers: { ...headers, 'Content-Range': `bytes */${row.size}` },
          })
        }
        const part = await readRange(row, range.start, range.end)
        if (!part) return new Response('Missing piece', { status: 500 })
        return new Response(part.body, {
          status: 206,
          headers: {
            ...headers,
            'Content-Length': String(part.body.byteLength),
            'Content-Range': `bytes ${part.start}-${part.end}/${row.size}`,
          },
        })
      },
    },
  },
})
