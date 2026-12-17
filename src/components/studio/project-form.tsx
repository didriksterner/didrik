import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FileAudio,
  FileUp,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Controller,
  get,
  useFieldArray,
  useForm,
  useWatch,
  type FieldPath,
  type FieldErrors,
} from 'react-hook-form'
import { toast } from 'sonner'

import { Cover } from '@/components/archive/cover'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  fileKindLabels,
  fileKinds,
  projectStatuses,
  projectTypes,
  statusLabels,
  typeLabels,
} from '@/data/projects'
import { slugify } from '@/lib/catalog-schema'
import { audioAccept, uploadIdFromCover } from '@/lib/upload-limits'
import { deleteProject, saveProject } from '@/lib/studio.functions'
import { cn } from '@/lib/utils'
import { CoverUpload } from './cover-upload'
import { PartialDateInput } from './partial-date-input'
import { ProgressSlider } from './progress-slider'
import { FilePickButton } from './file-pick-button'
import { TrackAudioStatus, useTrackAudio } from './track-audio'
import { TrackLyricsField } from './track-lyrics-field'
import { VaultFileStatus, useVaultUploads } from './vault-section'
import {
  type ProjectFormValues,
  formToInput,
  formToPreview,
  projectFormSchema,
  today,
} from './project-form-model'

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30 [&>option]:bg-popover'

type Props = {
  id: number | null
  initial: ProjectFormValues
  /** Artist names already in the catalog, offered as suggestions. */
  artists: string[]
}

export function ProjectForm({ id, initial, artists }: Props) {
  const router = useRouter()
  const navigate = useNavigate()
  const [slugTouched, setSlugTouched] = useState(id !== null)
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: initial,
    mode: 'onTouched',
  })
  const {
    register,
    control,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = form

  const values = useWatch({ control }) as ProjectFormValues
  const tracks = useFieldArray({ control, name: 'tracks' })
  const credits = useFieldArray({ control, name: 'credits' })
  const links = useFieldArray({ control, name: 'links' })
  const files = useFieldArray({ control, name: 'files' })
  const vault = useVaultUploads(form, files)
  const songs = useTrackAudio(form, tracks)
  const [coverBusy, setCoverBusy] = useState(false)
  const uploading = vault.busy || songs.busy || coverBusy

  const submit = form.handleSubmit(
    async (v) => {
      if (uploading) {
        toast.error('Wait for the uploads to finish, then save.')
        return
      }
      form.clearErrors('root')
      try {
        const saved = await saveProject({
          data: { id, project: formToInput(v) },
        })
        await router.invalidate()
        form.reset(v)
        if (v.published) {
          toast.success('Saved and published.')
        } else {
          toast.success('Saved as a draft.', {
            description:
              'Only you can see it. Find it under Drafts on the Projects page.',
            action: {
              label: 'Preview',
              onClick: () =>
                void navigate({
                  to: '/projects/$slug',
                  params: { slug: saved.slug },
                }),
            },
          })
        }
        if (id === null) {
          await navigate({
            to: '/studio/projects/$id',
            params: { id: String(saved.id) },
            replace: true,
          })
        }
      } catch (error) {
        const message =
          error instanceof Error && error.message.startsWith('Another project')
            ? error.message
            : 'The project couldn’t be saved. Check your connection and try again.'
        form.setError('root', { message })
        toast.error(message)
      }
    },
    () => toast.error('Some fields need attention before saving.'),
  )

  const fieldProps = (name: FieldPath<ProjectFormValues>) => ({
    id: name,
    'aria-invalid': get(errors, name) ? true : undefined,
    'aria-describedby': get(errors, name) ? `${name}-error` : undefined,
  })

  return (
    <form onSubmit={submit} noValidate className="pb-28">
      <fieldset
        disabled={isSubmitting}
        className="grid gap-10 lg:grid-cols-[1fr_18rem]"
      >
        <legend className="sr-only">Project details</legend>
        <div className="min-w-0 space-y-10">
          <Section
            title="Basics"
            description="What it is and when it came out."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                name="title"
                label="Title"
                errors={errors}
                className="sm:col-span-2"
              >
                <Input
                  {...fieldProps('title')}
                  {...register('title', {
                    onChange: (e) => {
                      if (!slugTouched)
                        setValue('slug', slugify(e.target.value), {
                          shouldValidate: Boolean(errors.slug),
                        })
                    },
                  })}
                />
              </Field>
              <Field
                name="slug"
                label="URL slug"
                hint={`Page address: /projects/${values.slug || '…'}`}
                errors={errors}
              >
                <Input
                  {...fieldProps('slug')}
                  {...register('slug', {
                    onChange: () => setSlugTouched(true),
                  })}
                  spellCheck={false}
                />
              </Field>
              <Field
                name="artist"
                label="Artist"
                hint="Pick one you've used or type a new name."
                errors={errors}
              >
                <Input
                  list="artist-suggestions"
                  autoComplete="off"
                  {...fieldProps('artist')}
                  {...register('artist')}
                />
                <datalist id="artist-suggestions">
                  {artists.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </Field>
              <Field name="type" label="Type" errors={errors}>
                <select
                  {...fieldProps('type')}
                  {...register('type')}
                  className={selectClass}
                >
                  {projectTypes.map((t) => (
                    <option key={t} value={t}>
                      {typeLabels[t]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field name="status" label="Status" errors={errors}>
                <select
                  {...fieldProps('status')}
                  {...register('status')}
                  className={selectClass}
                >
                  {projectStatuses.map((s) => (
                    <option key={s} value={s}>
                      {statusLabels[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                name="date"
                label={
                  values.status === 'released' ? 'Release date' : 'Last session'
                }
                hint="Not sure of the day? Choose “Year only” or “Month and year”."
                errors={errors}
              >
                <Controller
                  control={control}
                  name="date"
                  render={({ field }) => (
                    <PartialDateInput
                      id="date"
                      label={
                        values.status === 'released'
                          ? 'Release date'
                          : 'Last session'
                      }
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={Boolean(errors.date)}
                      describedBy={errors.date ? 'date-error' : undefined}
                    />
                  )}
                />
              </Field>
              {values.status !== 'released' && (
                <Field
                  name="progress"
                  label="How close to finished"
                  hint="Shown as a progress bar when this project is on the bench."
                  errors={errors}
                  className="sm:col-span-2"
                >
                  <Controller
                    control={control}
                    name="progress"
                    render={({ field }) => (
                      <ProgressSlider
                        id="progress"
                        label="How close to finished"
                        value={field.value === '' ? 0 : Number(field.value)}
                        onChange={(n) => field.onChange(String(n))}
                      />
                    )}
                  />
                </Field>
              )}
            </div>
          </Section>

          <Section title="Words" description="The text on the project page.">
            <div className="space-y-5">
              <Field
                name="tagline"
                label="Tagline"
                hint="One sentence shown under the title and in search results."
                errors={errors}
              >
                <Textarea
                  rows={2}
                  {...fieldProps('tagline')}
                  {...register('tagline')}
                />
              </Field>
              <Field
                name="genres"
                label="Genres"
                hint="Separate with commas."
                errors={errors}
              >
                <Input
                  placeholder="Ambient folk, Slowcore"
                  {...fieldProps('genres')}
                  {...register('genres')}
                />
              </Field>
              <Field
                name="notes"
                label="Liner notes"
                hint="Leave an empty line between paragraphs."
                errors={errors}
              >
                <Textarea
                  rows={8}
                  className="min-h-40"
                  {...fieldProps('notes')}
                  {...register('notes')}
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Tracklist"
            description="In playing order. Lengths as minutes:seconds. Upload a recording to make a track playable on the site; tracks without one play as a silent preview."
          >
            <ol className="space-y-3">
              {tracks.fields.map((field, i) => (
                <li
                  key={field.id}
                  className="grid grid-cols-[1.5rem_1fr_auto] items-start gap-3 sm:grid-cols-[1.5rem_1fr_6rem_10rem_auto]"
                >
                  <span className="pt-2 text-right font-mono text-xs text-muted-foreground">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <RowField
                    name={`tracks.${i}.title`}
                    label={`Track ${i + 1} title`}
                    errors={errors}
                  >
                    <Input
                      placeholder="Title"
                      {...fieldProps(`tracks.${i}.title`)}
                      {...register(`tracks.${i}.title`)}
                    />
                  </RowField>
                  <RowActions
                    className="sm:order-last"
                    label={`track ${i + 1}`}
                    onUp={i > 0 ? () => tracks.move(i, i - 1) : undefined}
                    onDown={
                      i < tracks.fields.length - 1
                        ? () => tracks.move(i, i + 1)
                        : undefined
                    }
                    onRemove={() => {
                      const key = form.getValues(`tracks.${i}.audioId`)
                      if (key) songs.cancel(key)
                      tracks.remove(i)
                    }}
                  />
                  <RowField
                    name={`tracks.${i}.duration`}
                    label={`Track ${i + 1} length`}
                    errors={errors}
                    className="col-start-2 sm:col-start-auto"
                  >
                    <Input
                      placeholder="4:12"
                      inputMode="numeric"
                      {...fieldProps(`tracks.${i}.duration`)}
                      {...register(`tracks.${i}.duration`)}
                    />
                  </RowField>
                  <RowField
                    name={`tracks.${i}.note`}
                    label={`Track ${i + 1} note`}
                    errors={errors}
                    className="col-start-2 sm:col-start-auto"
                  >
                    <Input
                      placeholder="Note (optional)"
                      {...fieldProps(`tracks.${i}.note`)}
                      {...register(`tracks.${i}.note`)}
                    />
                  </RowField>
                  <TrackAudioStatus form={form} index={i} audio={songs} />
                  <TrackLyricsField form={form} index={i} />
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <FilePickButton
                multiple
                accept={audioAccept}
                onPick={songs.addSongs}
              >
                <FileAudio /> Upload songs
              </FilePickButton>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  tracks.append({
                    title: '',
                    duration: '',
                    note: '',
                    audioId: '',
                    audioName: '',
                  })
                }
              >
                <Plus /> Add track
              </Button>
              <span className="text-xs text-muted-foreground">
                Pick several files at once to build the tracklist. Titles and
                lengths are filled in from the files.
              </span>
            </div>
          </Section>

          <Section title="Credits" description="Who did what.">
            <ul className="space-y-3">
              {credits.fields.map((field, i) => (
                <li
                  key={field.id}
                  className="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <RowField
                    name={`credits.${i}.role`}
                    label={`Credit ${i + 1} role`}
                    errors={errors}
                  >
                    <Input
                      placeholder="Role, e.g. Mixed"
                      {...fieldProps(`credits.${i}.role`)}
                      {...register(`credits.${i}.role`)}
                    />
                  </RowField>
                  <RowActions
                    className="sm:order-last"
                    label={`credit ${i + 1}`}
                    onUp={i > 0 ? () => credits.move(i, i - 1) : undefined}
                    onDown={
                      i < credits.fields.length - 1
                        ? () => credits.move(i, i + 1)
                        : undefined
                    }
                    onRemove={() => credits.remove(i)}
                  />
                  <RowField
                    name={`credits.${i}.name`}
                    label={`Credit ${i + 1} name`}
                    errors={errors}
                  >
                    <Input
                      placeholder="Name"
                      {...fieldProps(`credits.${i}.name`)}
                      {...register(`credits.${i}.name`)}
                    />
                  </RowField>
                </li>
              ))}
            </ul>
            <AddButton onClick={() => credits.append({ role: '', name: '' })}>
              Add credit
            </AddButton>
          </Section>

          <Section title="Links" description="Where to listen or buy.">
            <ul className="space-y-3">
              {links.fields.map((field, i) => (
                <li
                  key={field.id}
                  className="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[10rem_1fr_auto]"
                >
                  <RowField
                    name={`links.${i}.label`}
                    label={`Link ${i + 1} label`}
                    errors={errors}
                  >
                    <Input
                      placeholder="Bandcamp"
                      {...fieldProps(`links.${i}.label`)}
                      {...register(`links.${i}.label`)}
                    />
                  </RowField>
                  <RowActions
                    className="sm:order-last"
                    label={`link ${i + 1}`}
                    onUp={i > 0 ? () => links.move(i, i - 1) : undefined}
                    onDown={
                      i < links.fields.length - 1
                        ? () => links.move(i, i + 1)
                        : undefined
                    }
                    onRemove={() => links.remove(i)}
                  />
                  <RowField
                    name={`links.${i}.href`}
                    label={`Link ${i + 1} address`}
                    errors={errors}
                  >
                    <Input
                      type="url"
                      placeholder="https://…"
                      {...fieldProps(`links.${i}.href`)}
                      {...register(`links.${i}.href`)}
                    />
                  </RowField>
                </li>
              ))}
            </ul>
            <AddButton onClick={() => links.append({ label: '', href: '' })}>
              Add link
            </AddButton>
          </Section>

          <Section
            title="The vault"
            description="The files you keep for this project. Upload them to store them privately, or just describe them. Visitors only see the list, never the files."
          >
            <ul className="space-y-4">
              {files.fields.map((field, i) => (
                <li
                  key={field.id}
                  className="grid grid-cols-2 gap-3 rounded-md border border-border/60 p-3 sm:grid-cols-[8rem_1fr_8rem_6rem_9rem_auto]"
                >
                  <RowField
                    name={`files.${i}.kind`}
                    label={`File ${i + 1} kind`}
                    errors={errors}
                  >
                    <select
                      {...fieldProps(`files.${i}.kind`)}
                      {...register(`files.${i}.kind`)}
                      className={selectClass}
                    >
                      {fileKinds.map((k) => (
                        <option key={k} value={k}>
                          {fileKindLabels[k]}
                        </option>
                      ))}
                    </select>
                  </RowField>
                  <RowField
                    name={`files.${i}.label`}
                    label={`File ${i + 1} description`}
                    errors={errors}
                  >
                    <Input
                      placeholder="Mix stems, all tracks"
                      {...fieldProps(`files.${i}.label`)}
                      {...register(`files.${i}.label`)}
                    />
                  </RowField>
                  <RowField
                    name={`files.${i}.format`}
                    label={`File ${i + 1} format`}
                    errors={errors}
                  >
                    <Input
                      placeholder="WAV"
                      {...fieldProps(`files.${i}.format`)}
                      {...register(`files.${i}.format`)}
                    />
                  </RowField>
                  <RowField
                    name={`files.${i}.size`}
                    label={`File ${i + 1} size`}
                    errors={errors}
                  >
                    <Input
                      placeholder="2.1 GB"
                      {...fieldProps(`files.${i}.size`)}
                      {...register(`files.${i}.size`)}
                    />
                  </RowField>
                  <RowField
                    name={`files.${i}.added`}
                    label={`File ${i + 1} date added`}
                    errors={errors}
                  >
                    <Input
                      type="date"
                      {...fieldProps(`files.${i}.added`)}
                      {...register(`files.${i}.added`)}
                    />
                  </RowField>
                  <RowActions
                    label={`file ${i + 1}`}
                    onUp={i > 0 ? () => files.move(i, i - 1) : undefined}
                    onDown={
                      i < files.fields.length - 1
                        ? () => files.move(i, i + 1)
                        : undefined
                    }
                    onRemove={() => {
                      const key = form.getValues(`files.${i}.uploadId`)
                      if (key) vault.cancel(key)
                      files.remove(i)
                    }}
                  />
                  <VaultFileStatus form={form} index={i} uploads={vault} />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <FilePickButton multiple onPick={vault.addFiles}>
                <FileUp /> Upload files
              </FilePickButton>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  files.append({
                    kind: 'master',
                    label: '',
                    format: '',
                    size: '',
                    added: today(),
                    uploadId: '',
                    fileName: '',
                    bytes: 0,
                  })
                }
              >
                <Plus /> Describe a file
              </Button>
              <span className="text-xs text-muted-foreground">
                Large files upload in pieces; keep this page open until they
                finish.
              </span>
            </div>
          </Section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <Label htmlFor="published">Public</Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  {values.published
                    ? 'Visible on the site.'
                    : 'Draft. Only you can see it. Drafts are listed at the top of the Projects page.'}
                </p>
                {id !== null && !initial.published && (
                  <Link
                    to="/projects/$slug"
                    params={{ slug: initial.slug }}
                    className="mt-2 inline-block rounded-sm text-xs text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Preview the draft page
                  </Link>
                )}
              </div>
              <Controller
                control={control}
                name="published"
                render={({ field }) => (
                  <Switch
                    id="published"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <p className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
              Sleeve
            </p>
            <div className="mt-3 overflow-hidden rounded-sm shadow-lg">
              <Cover project={formToPreview(values)} width={256} />
            </div>
            <div className="mt-4 space-y-4">
              <CoverUpload form={form} onBusyChange={setCoverBusy} />
              {uploadIdFromCover(values.cover ?? '') ? (
                <p className="text-xs text-muted-foreground">
                  Using your uploaded image.
                </p>
              ) : (
                <Field
                  name="cover"
                  label="…or paste an image link"
                  hint="Optional. Without a cover, a typographic sleeve is drawn from the colors below."
                  errors={errors}
                >
                  <Input
                    type="url"
                    placeholder="https://…/cover.jpg"
                    {...fieldProps('cover')}
                    {...register('cover')}
                  />
                </Field>
              )}
              <div className="grid grid-cols-2 gap-3">
                <ColorField name="sleeveBg" label="Background" form={form} />
                <ColorField name="sleeveInk" label="Ink" form={form} />
              </div>
            </div>
          </div>
        </aside>
      </fieldset>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {id !== null && <DeleteProject id={id} title={initial.title} />}
            {id !== null && initial.slug && (
              <Button variant="ghost" asChild>
                <Link to="/projects/$slug" params={{ slug: initial.slug }}>
                  <Eye /> View page
                </Link>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3">
            {errors.root && (
              <p role="alert" className="max-w-md text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            {!errors.root && isDirty && (
              <p className="hidden text-xs text-muted-foreground sm:block">
                Unsaved changes
              </p>
            )}
            <Button variant="ghost" asChild>
              <Link to="/studio">Back</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting || uploading}>
              {uploading
                ? 'Uploading…'
                : isSubmitting
                  ? 'Saving…'
                  : id === null
                    ? 'Create project'
                    : 'Save changes'}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="border-t border-border/60 pt-6">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">{description}</p>
      {children}
    </section>
  )
}

function Field({
  name,
  label,
  hint,
  errors,
  className,
  children,
}: {
  name: FieldPath<ProjectFormValues>
  label: string
  hint?: string
  errors: FieldErrors<ProjectFormValues>
  className?: string
  children: ReactNode
}) {
  const error = get(errors, name)?.message as string | undefined
  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** A field in a repeating row: the label is kept for screen readers only. */
function RowField({
  name,
  label,
  errors,
  className,
  children,
}: {
  name: FieldPath<ProjectFormValues>
  label: string
  errors: FieldErrors<ProjectFormValues>
  className?: string
  children: ReactNode
}) {
  const error = get(errors, name)?.message as string | undefined
  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <Label htmlFor={name} className="sr-only">
        {label}
      </Label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function ColorField({
  name,
  label,
  form,
}: {
  name: 'sleeveBg' | 'sleeveInk'
  label: string
  form: ReturnType<typeof useForm<ProjectFormValues>>
}) {
  const error = form.formState.errors[name]?.message
  const value = useWatch({ control: form.control, name })
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
          onChange={(e) =>
            form.setValue(name, e.target.value, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1"
        />
        <Input
          id={name}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          {...form.register(name)}
          className="font-mono text-xs"
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function RowActions({
  label,
  onUp,
  onDown,
  onRemove,
  className,
}: {
  label: string
  onUp?: () => void
  onDown?: () => void
  onRemove: () => void
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onUp}
        disabled={!onUp}
        aria-label={`Move ${label} up`}
      >
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onDown}
        disabled={!onDown}
        aria-label={`Move ${label} down`}
      >
        <ArrowDown />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="hover:text-destructive"
      >
        <Trash2 />
      </Button>
    </div>
  )
}

function AddButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="mt-4"
      onClick={onClick}
    >
      <Plus /> {children}
    </Button>
  )
}

function DeleteProject({ id, title }: { id: number; title: string }) {
  const router = useRouter()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function remove() {
    setPending(true)
    try {
      await deleteProject({ data: { id } })
      await router.invalidate()
      toast.success(`Deleted “${title}”.`)
      await navigate({ to: '/studio' })
    } catch {
      setPending(false)
      toast.error('Couldn’t delete the project. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:text-destructive"
        >
          <Trash2 /> Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{title}”?</DialogTitle>
          <DialogDescription>
            The project, its tracklist, notes, credits and vault list are
            removed from the archive. This can’t be undone. To hide it instead,
            switch it to a draft.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={pending}>
              Keep it
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={remove}
            disabled={pending}
          >
            {pending ? 'Deleting…' : 'Delete project'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
