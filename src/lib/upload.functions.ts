import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '../../db/index'
import { uploads } from '../../db/schema'
import { requireOwner } from './require-owner'
import {
  CHUNK_SIZE,
  MAX_AUDIO_BYTES,
  MAX_COVER_BYTES,
  MAX_VAULT_BYTES,
  coverTypes,
  formatBytes,
  isAudioFile,
} from './upload-limits'
import {
  cleanUpAbandonedUploads,
  getChunk,
  getUpload,
  missingChunks,
} from './uploads.server'
import { looksLikeImage, sniffAudioType } from './file-sniff'

const startInput = z.object({
  purpose: z.enum(['cover', 'vault', 'audio']),
  filename: z.string().trim().min(1).max(255),
  contentType: z.string().trim().max(200),
  size: z.number().int().positive(),
})

/** Registers a new upload and tells the browser how to split it. */
export const startUpload = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(startInput)
  .handler(async ({ data }) => {
    if (data.purpose === 'cover') {
      if (!(coverTypes as readonly string[]).includes(data.contentType)) {
        throw new Error('Covers must be JPEG, PNG, WebP, AVIF or GIF images.')
      }
      if (data.size > MAX_COVER_BYTES) {
        throw new Error(
          `Covers can be up to ${formatBytes(MAX_COVER_BYTES)}. Export a smaller image and try again.`,
        )
      }
    } else if (data.purpose === 'audio') {
      if (!isAudioFile(data.filename, data.contentType)) {
        throw new Error(
          'Songs must be MP3, M4A/AAC, WAV, FLAC, OGG/Opus or WebM audio.',
        )
      }
      if (data.size > MAX_AUDIO_BYTES) {
        throw new Error(
          `Songs can be up to ${formatBytes(MAX_AUDIO_BYTES)}. Export a smaller file (for example a 320 kbps MP3) and try again.`,
        )
      }
    } else if (data.size > MAX_VAULT_BYTES) {
      throw new Error(
        `Vault files can be up to ${formatBytes(MAX_VAULT_BYTES)}. Split or compress it first.`,
      )
    }

    // Tidy up old unfinished uploads while we're here; never block on it.
    await cleanUpAbandonedUploads().catch(() => undefined)

    const id = crypto.randomUUID()
    const chunkCount = Math.ceil(data.size / CHUNK_SIZE)
    await db.insert(uploads).values({
      id,
      purpose: data.purpose,
      filename: data.filename,
      contentType:
        data.purpose === 'cover'
          ? data.contentType
          : data.contentType || 'application/octet-stream',
      size: data.size,
      chunkSize: CHUNK_SIZE,
      chunkCount,
    })
    return { id, chunkSize: CHUNK_SIZE, chunkCount }
  })

/** Confirms every piece arrived and marks the upload ready to use. */
export const completeUpload = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => {
    const row = await getUpload(data.id)
    if (!row) throw new Error('This upload has expired. Please upload again.')
    if (row.status === 'ready') return { id: row.id }

    const missing = await missingChunks(row)
    if (missing.length > 0) {
      throw new Error('Part of the file didn’t arrive. Please upload it again.')
    }
    if (row.purpose === 'cover') {
      const first = await getChunk(row.id, 0)
      if (!first || !looksLikeImage(new Uint8Array(first), row.contentType)) {
        throw new Error('That file isn’t a readable image.')
      }
    }
    let contentType = row.contentType
    if (row.purpose === 'audio') {
      const first = await getChunk(row.id, 0)
      const sniffed = first ? sniffAudioType(new Uint8Array(first)) : null
      if (!sniffed) {
        throw new Error('That file isn’t an audio format browsers can play.')
      }
      contentType = sniffed
    }
    await db
      .update(uploads)
      .set({ status: 'ready', completedAt: new Date(), contentType })
      .where(eq(uploads.id, row.id))
    return { id: row.id }
  })
