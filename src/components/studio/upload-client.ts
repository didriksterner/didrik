import { completeUpload, startUpload } from '@/lib/upload.functions'
import type { UploadPurpose } from '@/lib/upload-limits'

/**
 * Sends a file to the archive in pieces, a few at a time, retrying pieces that
 * fail. Resolves with the upload id once the server has confirmed every piece.
 */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  const { id, chunkSize, chunkCount } = await startUpload({
    data: {
      purpose,
      filename: file.name,
      contentType: file.type,
      size: file.size,
    },
  })

  let next = 0
  let sent = 0
  onProgress(0)

  async function sendPiece(index: number) {
    const body = file.slice(index * chunkSize, (index + 1) * chunkSize)
    for (let attempt = 1; ; attempt++) {
      signal?.throwIfAborted()
      try {
        const res = await fetch(`/api/uploads/${id}/${index}`, {
          method: 'PUT',
          headers: {
            'content-type': 'application/octet-stream',
            'x-archive-request': '1',
          },
          body,
          signal,
        })
        if (res.ok) return
        // Client errors won't fix themselves; give up straight away.
        if (res.status < 500 && res.status !== 429) {
          const { error } = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          throw new UploadError(error ?? 'The upload was refused.')
        }
      } catch (error) {
        if (error instanceof UploadError || signal?.aborted) throw error
        if (attempt >= 4) throw error
      }
      if (attempt >= 4) throw new UploadError('The upload kept failing.')
      await new Promise((r) => setTimeout(r, 800 * 2 ** attempt))
    }
  }

  async function worker() {
    while (next < chunkCount) {
      const index = next++
      await sendPiece(index)
      sent++
      onProgress(sent / chunkCount)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(3, chunkCount) }, () => worker()),
  )
  await completeUpload({ data: { id } })
  onProgress(1)
  return id
}

export class UploadError extends Error {}

export function uploadErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError')
    return 'Upload cancelled.'
  if (
    error instanceof Error &&
    error.message &&
    !/fetch|network/i.test(error.message)
  )
    return error.message
  return 'The upload failed. Check your connection and try again.'
}

/**
 * Downloads a private vault file. Small files use a normal download; large ones
 * are fetched piece by piece and saved straight to disk where the browser
 * supports it.
 */
export async function downloadVaultFile(
  uploadId: string,
  onProgress: (fraction: number) => void,
) {
  const infoRes = await fetch(`/api/vault/${uploadId}?info`, {
    headers: { 'x-archive-request': '1' },
  })
  if (!infoRes.ok)
    throw new UploadError('You need to be signed in to download.')
  const info = (await infoRes.json()) as {
    filename: string
    size: number
    chunkCount: number
    direct: boolean
  }

  if (info.direct) {
    const a = document.createElement('a')
    a.href = `/api/vault/${uploadId}`
    a.download = info.filename
    document.body.append(a)
    a.click()
    a.remove()
    return
  }

  type SavePicker = (opts: { suggestedName: string }) => Promise<{
    createWritable: () => Promise<{
      write: (data: ArrayBuffer) => Promise<void>
      close: () => Promise<void>
      abort: () => Promise<void>
    }>
  }>
  const picker = (window as unknown as { showSaveFilePicker?: SavePicker })
    .showSaveFilePicker
  const writable = picker
    ? await (await picker({ suggestedName: info.filename })).createWritable()
    : null
  const parts: Blob[] = []

  try {
    for (let i = 0; i < info.chunkCount; i++) {
      let data: ArrayBuffer | null = null
      for (let attempt = 1; attempt <= 4 && !data; attempt++) {
        const res = await fetch(`/api/vault/${uploadId}?part=${i}`, {
          headers: { 'x-archive-request': '1' },
        }).catch(() => null)
        if (res?.ok) data = await res.arrayBuffer()
        else await new Promise((r) => setTimeout(r, 800 * 2 ** attempt))
      }
      if (!data) throw new UploadError('The download kept failing.')
      if (writable) await writable.write(data)
      else parts.push(new Blob([data]))
      onProgress((i + 1) / info.chunkCount)
    }
  } catch (error) {
    await writable?.abort()
    throw error
  }

  if (writable) {
    await writable.close()
    return
  }
  const url = URL.createObjectURL(new Blob(parts))
  const a = document.createElement('a')
  a.href = url
  a.download = info.filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Reads a recording's length in the browser. Resolves null if it can't. */
export function readAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    const done = (value: number | null) => {
      clearTimeout(timer)
      audio.removeAttribute('src')
      URL.revokeObjectURL(url)
      resolve(value)
    }
    const timer = setTimeout(() => done(null), 15_000)
    audio.preload = 'metadata'
    audio.onloadedmetadata = () =>
      done(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null)
    audio.onerror = () => done(null)
    audio.src = url
  })
}

/** "03 - Salt Year (final mix).wav" -> "Salt Year (final mix)" */
export function titleFromFileName(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, '')
      .replace(/^\s*\d{1,3}\s*[-–.)_]?\s+/, '')
      .replace(/_/g, ' ')
      .trim() || name
  )
}
