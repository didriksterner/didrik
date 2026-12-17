import { useWatch, type useForm } from 'react-hook-form'

import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ProjectFormValues } from './project-form-model'

/**
 * A collapsible "Lyrics" box under one track in the project editor.
 * Line breaks are kept as typed. Lines like [Verse 1] or [Chorus] show up
 * as quiet section labels in the player.
 */
export function TrackLyricsField({
  form,
  index,
}: {
  form: ReturnType<typeof useForm<ProjectFormValues>>
  index: number
}) {
  const name = `tracks.${index}.lyrics` as const
  const value = useWatch({ control: form.control, name })
  const error = form.formState.errors.tracks?.[index]?.lyrics?.message

  return (
    <details className="col-span-full rounded-md border border-border/60 px-3 py-2">
      <summary className="cursor-pointer rounded-sm text-sm text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        Lyrics{value?.trim() ? ' (added)' : ''}
      </summary>
      <div className="mt-3 space-y-2">
        <Label htmlFor={name} className="sr-only">
          {`Track ${index + 1} lyrics`}
        </Label>
        <Textarea
          id={name}
          rows={10}
          aria-invalid={error ? true : undefined}
          placeholder={'[Verse 1]\nPaste or type the lyrics here…'}
          {...form.register(name)}
        />
        <p className="text-xs text-muted-foreground">
          Shown in the player on the site. Leave empty for no lyrics.
        </p>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </details>
  )
}
