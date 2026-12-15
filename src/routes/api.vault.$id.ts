import { createFileRoute } from '@tanstack/react-router'

import { ownerFromRequest } from '@/lib/owner-request.server'
import { DIRECT_DOWNLOAD_BYTES } from '@/lib/upload-limits'
import { getChunk, getUpload, streamUpload } from '@/lib/uploads.server'

const noStore = { 'Cache-Control': 'private, no-store' }

function attachmentName(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

/**
 * Private vault downloads, owner only.
 *   ?info          -> name, size and how to fetch it
 *   ?part=<n>      -> one piece of a large file
 *   (no query)     -> the whole file, for files small enough to send at once
 */
export const Route = createFileRoute('/api/vault/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        // Plain links can't send the custom header, so whole-file downloads
        // only need the session cookie; they never change anything.
        const url = new URL(request.url)
        const needsHeader =
          url.searchParams.has('info') || url.searchParams.has('part')
        const owner = await ownerFromRequest(request, {
          requireHeader: needsHeader,
        })
        if (!owner) {
          return Response.json(
            { error: 'Only the archive owner can download vault files.' },
            { status: 401, headers: noStore },
          )
        }
        const row = /^[0-9a-f-]{36}$/.test(params.id)
          ? await getUpload(params.id)
          : null
        if (!row || row.purpose !== 'vault' || row.status !== 'ready') {
          return Response.json(
            { error: 'File not found.' },
            { status: 404, headers: noStore },
          )
        }

        if (url.searchParams.has('info')) {
          return Response.json(
            {
              filename: row.filename,
              size: row.size,
              chunkCount: row.chunkCount,
              direct: row.size <= DIRECT_DOWNLOAD_BYTES,
            },
            { headers: noStore },
          )
        }

        const part = url.searchParams.get('part')
        if (part !== null) {
          const index = Number(part)
          if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= row.chunkCount
          ) {
            return new Response('Invalid part', {
              status: 400,
              headers: noStore,
            })
          }
          const chunk = await getChunk(row.id, index)
          if (!chunk)
            return new Response('Missing part', {
              status: 404,
              headers: noStore,
            })
          return new Response(chunk, {
            headers: { ...noStore, 'Content-Type': 'application/octet-stream' },
          })
        }

        if (row.size > DIRECT_DOWNLOAD_BYTES) {
          return new Response(
            'This file is downloaded in parts from the project page.',
            {
              status: 413,
              headers: noStore,
            },
          )
        }
        return new Response(streamUpload(row), {
          headers: {
            ...noStore,
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(row.size),
            'Content-Disposition': attachmentName(row.filename),
            'X-Content-Type-Options': 'nosniff',
          },
        })
      },
    },
  },
})
