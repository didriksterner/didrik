import { createFileRoute } from '@tanstack/react-router'

import { ownerFromRequest } from '@/lib/owner-request.server'
import { getUpload, putChunk } from '@/lib/uploads.server'

const noStore = { 'Cache-Control': 'private, no-store' }
const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: noStore })

/** Receives one piece of an upload started with `startUpload`. Owner only. */
export const Route = createFileRoute('/api/uploads/$id/$index')({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        if (!(await ownerFromRequest(request))) {
          return fail(401, 'Sign in to the Studio to upload.')
        }
        const index = Number(params.index)
        if (!/^[0-9a-f-]{36}$/.test(params.id) || !Number.isInteger(index)) {
          return fail(400, 'Invalid upload address.')
        }
        const row = await getUpload(params.id)
        if (!row || row.status !== 'uploading') {
          return fail(404, 'This upload has expired or already finished.')
        }
        if (index < 0 || index >= row.chunkCount) {
          return fail(400, 'Invalid piece number.')
        }
        const expected =
          index === row.chunkCount - 1
            ? row.size - row.chunkSize * (row.chunkCount - 1)
            : row.chunkSize
        const body = await request.arrayBuffer()
        if (body.byteLength !== expected) {
          return fail(400, 'This piece arrived incomplete.')
        }
        await putChunk(row.id, index, body)
        return new Response(null, { status: 204, headers: noStore })
      },
    },
  },
})
