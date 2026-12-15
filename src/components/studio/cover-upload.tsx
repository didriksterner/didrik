import { ImageUp, X } from 'lucide-react'
import { useState } from 'react'
import { type UseFormReturn, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  MAX_COVER_BYTES,
  coverTypes,
  formatBytes,
  mediaPrefix,
  uploadIdFromCover,
} from '@/lib/upload-limits'
import { FilePickButton } from './file-pick-button'
import type { ProjectFormValues } from './project-form-model'
import { uploadErrorMessage, uploadFile } from './upload-client'

/** Upload or remove the cover image. Returns whether an upload is running. */
export function CoverUpload({
  form,
  onBusyChange,
}: {
  form: UseFormReturn<ProjectFormValues>
  onBusyChange: (busy: boolean) => void
}) {
  const cover = useWatch({ control: form.control, name: 'cover' })
  const [progress, setProgress] = useState<number | null>(null)
  const uploaded = uploadIdFromCover(cover) !== null

  async function upload(file: File) {
    if (!(coverTypes as readonly string[]).includes(file.type)) {
      toast.error('Use a JPEG, PNG, WebP, AVIF or GIF image.')
      return
    }
    if (file.size > MAX_COVER_BYTES) {
      toast.error(
        `That image is ${formatBytes(file.size)}. Covers can be up to ${formatBytes(MAX_COVER_BYTES)}.`,
      )
      return
    }
    setProgress(0)
    onBusyChange(true)
    try {
      const id = await uploadFile(file, 'cover', setProgress)
      form.setValue('cover', `${mediaPrefix}${id}`, {
        shouldDirty: true,
        shouldValidate: true,
      })
      toast.success('Cover uploaded. Save the project to keep it.')
    } catch (error) {
      toast.error(uploadErrorMessage(error))
    } finally {
      setProgress(null)
      onBusyChange(false)
    }
  }

  if (progress !== null) {
    return (
      <div role="status" className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Uploading cover… {Math.round(progress * 100)}%
        </p>
        <Progress value={Math.round(progress * 100)} className="h-1.5" />
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilePickButton accept={coverTypes.join(',')} onPick={([f]) => upload(f)}>
        <ImageUp /> {uploaded ? 'Replace image' : 'Upload image'}
      </FilePickButton>
      {cover && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            form.setValue('cover', '', {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        >
          <X /> Remove
        </Button>
      )}
    </div>
  )
}
