import { AudioLines, FileAudio, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  type UseFieldArrayReturn,
  type UseFormReturn,
  useWatch,
} from 'react-hook-form'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { formatDuration } from '@/lib/format'
import {
  MAX_AUDIO_BYTES,
  audioAccept,
  formatBytes,
  isAudioFile,
} from '@/lib/upload-limits'
import { FilePickButton } from './file-pick-button'
import type { ProjectFormValues } from './project-form-model'
import {
  readAudioDuration,
  titleFromFileName,
  uploadErrorMessage,
  uploadFile,
} from './upload-client'

type Form = UseFormReturn<ProjectFormValues>
type Tracks = UseFieldArrayReturn<ProjectFormValues, 'tracks'>

const PENDING = 'pending:'

/** Upload logic for track recordings. */
export function useTrackAudio(form: Form, tracks: Tracks) {
  const [pending, setPending] = useState<
    Record<string, { progress: number; controller: AbortController }>
  >({})
  const busy = Object.keys(pending).length > 0

  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  const indexOf = (key: string) =>
    form.getValues('tracks').findIndex((t) => t.audioId === key)

  function usable(file: File) {
    if (!isAudioFile(file.name, file.type)) {
      toast.error(
        `${file.name} isn’t a supported audio file. Use MP3, M4A/AAC, WAV, FLAC, OGG/Opus or WebM.`,
      )
      return false
    }
    if (file.size > MAX_AUDIO_BYTES) {
      toast.error(
        `${file.name} is larger than ${formatBytes(MAX_AUDIO_BYTES)}. Export a smaller file, for example a 320 kbps MP3.`,
      )
      return false
    }
    return true
  }

  function start(file: File, key: string) {
    const controller = new AbortController()
    setPending((p) => ({ ...p, [key]: { progress: 0, controller } }))

    // Fill in the length from the file while it uploads.
    void readAudioDuration(file).then((seconds) => {
      const i = indexOf(key)
      if (i >= 0 && seconds !== null)
        form.setValue(`tracks.${i}.duration`, formatDuration(seconds), {
          shouldDirty: true,
          shouldValidate: true,
        })
    })

    uploadFile(
      file,
      'audio',
      (progress) =>
        setPending((p) =>
          p[key] ? { ...p, [key]: { ...p[key], progress } } : p,
        ),
      controller.signal,
    )
      .then((id) => {
        const i = indexOf(key)
        if (i >= 0)
          form.setValue(`tracks.${i}.audioId`, id, { shouldDirty: true })
      })
      .catch((error) => {
        const i = indexOf(key)
        if (i >= 0) {
          form.setValue(`tracks.${i}.audioId`, '')
          form.setValue(`tracks.${i}.audioName`, '')
        }
        if (!controller.signal.aborted)
          toast.error(`${file.name}: ${uploadErrorMessage(error)}`)
      })
      .finally(() =>
        setPending((p) => {
          const rest = { ...p }
          delete rest[key]
          return rest
        }),
      )
  }

  /** One new track per picked file, in file-name order. */
  function addSongs(picked: File[]) {
    const files = picked
      .filter(usable)
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true }),
      )
    if (files.length === 0) return
    // Replace the single empty row a new project starts with.
    const current = form.getValues('tracks')
    if (current.length === 1 && !current[0].title && !current[0].audioId)
      tracks.remove(0)
    for (const file of files) {
      const key = PENDING + crypto.randomUUID()
      tracks.append(
        {
          title: titleFromFileName(file.name),
          duration: '',
          note: '',
          audioId: key,
          audioName: file.name,
        },
        { shouldFocus: false },
      )
      start(file, key)
    }
    toast.success(
      `Uploading ${files.length} ${files.length === 1 ? 'song' : 'songs'}. Check the titles, then save.`,
    )
  }

  /** Adds or replaces the recording of an existing track. */
  function attach(index: number, file: File) {
    if (!usable(file)) return
    const key = PENDING + crypto.randomUUID()
    const row = form.getValues(`tracks.${index}`)
    form.setValue(
      `tracks.${index}`,
      {
        ...row,
        title: row.title || titleFromFileName(file.name),
        audioId: key,
        audioName: file.name,
      },
      { shouldDirty: true },
    )
    start(file, key)
  }

  function cancel(key: string) {
    pending[key]?.controller.abort()
  }

  function detach(index: number) {
    form.setValue(`tracks.${index}.audioId`, '', { shouldDirty: true })
    form.setValue(`tracks.${index}.audioName`, '')
  }

  return { pending, busy, addSongs, attach, cancel, detach }
}

/** The recording line under a track row. */
export function TrackAudioStatus({
  form,
  index,
  audio,
}: {
  form: Form
  index: number
  audio: ReturnType<typeof useTrackAudio>
}) {
  const row = useWatch({ control: form.control, name: `tracks.${index}` })
  if (!row) return null
  const job = row.audioId ? audio.pending[row.audioId] : undefined

  if (!row.audioId) {
    return (
      <div className="col-span-full col-start-2 flex items-center gap-2 sm:col-start-2">
        <FilePickButton
          variant="ghost"
          size="xs"
          accept={audioAccept}
          onPick={([file]) => audio.attach(index, file)}
        >
          <FileAudio /> Upload audio
        </FilePickButton>
      </div>
    )
  }

  return (
    <div className="col-span-full col-start-2 flex flex-wrap items-center gap-3 rounded-sm bg-muted/50 px-3 py-1.5 sm:col-start-2">
      <AudioLines className="size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 truncate text-xs">
        {row.audioName || 'Recording'}
      </span>
      {job ? (
        <>
          <Progress
            value={Math.round(job.progress * 100)}
            className="h-1.5 w-28"
            aria-label={`Uploading ${row.audioName}`}
          />
          <span className="w-9 text-right font-mono text-xs text-muted-foreground">
            {Math.round(job.progress * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => audio.cancel(row.audioId)}
          >
            <X /> Cancel
          </Button>
        </>
      ) : (
        <>
          <FilePickButton
            variant="ghost"
            size="xs"
            accept={audioAccept}
            onPick={([file]) => audio.attach(index, file)}
          >
            Replace
          </FilePickButton>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => audio.detach(index)}
          >
            <X /> Remove audio
          </Button>
        </>
      )}
    </div>
  )
}
