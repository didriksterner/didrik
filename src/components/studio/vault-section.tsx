import { FileUp, HardDriveUpload, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  type UseFieldArrayReturn,
  type UseFormReturn,
  useWatch,
} from 'react-hook-form'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { type FileKind } from '@/data/projects'
import {
  MAX_VAULT_BYTES,
  formatBytes,
  formatFromName,
} from '@/lib/upload-limits'
import { FilePickButton } from './file-pick-button'
import type { ProjectFormValues } from './project-form-model'
import { today } from './project-form-model'
import { uploadErrorMessage, uploadFile } from './upload-client'

type Form = UseFormReturn<ProjectFormValues>
type Files = UseFieldArrayReturn<ProjectFormValues, 'files'>

/** Uploads in flight, keyed by the temporary `pending:` id stored in the row. */
export type PendingUploads = Record<
  string,
  { progress: number; controller: AbortController }
>

const PENDING = 'pending:'

export function guessKind(name: string): FileKind {
  const ext = formatFromName(name).toLowerCase()
  if (
    ['als', 'logicx', 'ptx', 'flp', 'rpp', 'cpr', 'song', 'bwproject'].includes(
      ext,
    )
  )
    return 'session'
  if (['pdf', 'txt', 'doc', 'docx', 'rtf', 'md'].includes(ext)) return 'lyrics'
  if (
    [
      'jpg',
      'jpeg',
      'png',
      'tif',
      'tiff',
      'psd',
      'raw',
      'heic',
      'webp',
    ].includes(ext)
  )
    return 'artwork'
  if (['m4a', 'mp3', 'ogg', 'opus', 'amr'].includes(ext)) return 'demo'
  if (ext === 'zip') return 'stems'
  return 'master'
}

/**
 * Upload logic for the vault rows. Returns the pending uploads so the editor can
 * block saving until they finish, plus actions for the rows.
 */
export function useVaultUploads(form: Form, files: Files) {
  const [pending, setPending] = useState<PendingUploads>({})
  const busy = Object.keys(pending).length > 0

  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  function indexOf(key: string) {
    return form.getValues('files').findIndex((f) => f.uploadId === key)
  }

  function start(file: File, key: string) {
    const controller = new AbortController()
    setPending((p) => ({ ...p, [key]: { progress: 0, controller } }))
    uploadFile(
      file,
      'vault',
      (progress) =>
        setPending((p) =>
          p[key] ? { ...p, [key]: { ...p[key], progress } } : p,
        ),
      controller.signal,
    )
      .then((id) => {
        const i = indexOf(key)
        if (i >= 0)
          form.setValue(`files.${i}.uploadId`, id, { shouldDirty: true })
        toast.success(`Uploaded ${file.name}. Save the project to keep it.`)
      })
      .catch((error) => {
        const i = indexOf(key)
        if (i >= 0) {
          form.setValue(`files.${i}.uploadId`, '')
          form.setValue(`files.${i}.fileName`, '')
          form.setValue(`files.${i}.bytes`, 0)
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

  function tooBig(file: File) {
    if (file.size <= MAX_VAULT_BYTES) return false
    toast.error(
      `${file.name} is larger than ${formatBytes(MAX_VAULT_BYTES)}. Split or compress it first.`,
    )
    return true
  }

  /** New rows, one per picked file. */
  function addFiles(picked: File[]) {
    for (const file of picked) {
      if (tooBig(file)) continue
      const key = PENDING + crypto.randomUUID()
      files.append(
        {
          kind: guessKind(file.name),
          label: file.name.replace(/\.[^.]+$/, ''),
          format: formatFromName(file.name),
          size: formatBytes(file.size),
          added: today(),
          uploadId: key,
          fileName: file.name,
          bytes: file.size,
        },
        { shouldFocus: false },
      )
      start(file, key)
    }
  }

  /** Attaches a file to an existing row that so far was only a description. */
  function attach(index: number, file: File) {
    if (tooBig(file)) return
    const key = PENDING + crypto.randomUUID()
    const row = form.getValues(`files.${index}`)
    form.setValue(
      `files.${index}`,
      {
        ...row,
        format: row.format || formatFromName(file.name),
        size: formatBytes(file.size),
        uploadId: key,
        fileName: file.name,
        bytes: file.size,
      },
      { shouldDirty: true },
    )
    start(file, key)
  }

  function cancel(key: string) {
    pending[key]?.controller.abort()
  }

  function detach(index: number) {
    form.setValue(`files.${index}.uploadId`, '', { shouldDirty: true })
    form.setValue(`files.${index}.fileName`, '')
    form.setValue(`files.${index}.bytes`, 0)
  }

  return { pending, busy, addFiles, attach, cancel, detach }
}

/** The stored-file line under a vault row. */
export function VaultFileStatus({
  form,
  index,
  uploads,
}: {
  form: Form
  index: number
  uploads: ReturnType<typeof useVaultUploads>
}) {
  const row = useWatch({ control: form.control, name: `files.${index}` })
  if (!row) return null
  const job = row.uploadId ? uploads.pending[row.uploadId] : undefined

  if (!row.uploadId) {
    return (
      <div className="col-span-full flex items-center gap-2">
        <FilePickButton
          variant="ghost"
          size="xs"
          onPick={([file]) => uploads.attach(index, file)}
        >
          <FileUp /> Upload the file
        </FilePickButton>
        <span className="text-xs text-muted-foreground">
          Optional. Stored privately, only you can download it.
        </span>
      </div>
    )
  }

  return (
    <div className="col-span-full flex flex-wrap items-center gap-3 rounded-sm bg-muted/50 px-3 py-2">
      <HardDriveUpload className="size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 truncate text-sm">
        {row.fileName}
        <span className="ml-2 font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
          {formatBytes(row.bytes)}
        </span>
      </span>
      {job ? (
        <>
          <Progress
            value={Math.round(job.progress * 100)}
            className="h-1.5 w-32"
            aria-label={`Uploading ${row.fileName}`}
          />
          <span className="w-10 text-right font-mono text-xs text-muted-foreground">
            {Math.round(job.progress * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => uploads.cancel(row.uploadId)}
          >
            <X /> Cancel
          </Button>
        </>
      ) : (
        <>
          <span className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
            Stored privately
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => uploads.detach(index)}
          >
            <X /> Remove file
          </Button>
        </>
      )}
    </div>
  )
}
