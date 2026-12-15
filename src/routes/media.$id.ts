import { createFileRoute } from '@tanstack/react-router'

import { getUpload, streamUpload } from '@/lib/uploads.server'

/**
 * Serves uploaded cover images. Upload ids never change, so the response can be
 * cached for good. Vault files are never served here.
 */
export const Route = createFileRoute('/media/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const row = /^[0-9a-f-]{36}$/.test(params.id)
          ? await getUpload(params.id)
          : null
        if (!row || row.purpose !== 'cover' || row.status !== 'ready') {
          return new Response('Not found', { status: 404 })
        }
        return new Response(streamUpload(row), {
          headers: {
            'Content-Type': row.contentType,
            'Content-Length': String(row.size),
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
          },
        })
      },
    },
  },
})
