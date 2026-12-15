import { zodResolver } from '@hookform/resolvers/zod'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { EditorSkeleton } from '@/components/studio/editor-skeleton'
import { ProgressSlider } from '@/components/studio/progress-slider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { benchModes, homeDefaults } from '@/data/home'
import { type ProjectStatus, statusLabels } from '@/data/projects'
import { homeInput } from '@/lib/catalog-schema'
import { getStudioHome, saveHome } from '@/lib/studio.functions'

export const Route = createFileRoute('/studio/home')({
  loader: () => getStudioHome(),
  pendingComponent: EditorSkeleton,
  head: () => ({ meta: [{ title: 'Front page — Studio' }] }),
  component: FrontPageEditor,
})

/** Selects hold ids as strings; '' means "automatic". */
const formSchema = homeInput.extend({
  featuredProjectId: z.string(),
  benchProjectId: z.string(),
})
type FormValues = z.infer<typeof formSchema>

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30 [&>option]:bg-popover'

const benchModeLabels: Record<(typeof benchModes)[number], string> = {
  auto: 'Every project marked “In progress”',
  pick: 'One project I choose',
  none: 'Hide this section',
}

function FrontPageEditor() {
  const { settings, projects } = Route.useLoaderData()
  const router = useRouter()
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...settings,
      featuredProjectId: settings.featuredProjectId
        ? String(settings.featuredProjectId)
        : '',
      benchProjectId: settings.benchProjectId
        ? String(settings.benchProjectId)
        : '',
      benchProgress: projects
        .filter((p) => p.status !== 'released')
        .map((p) => ({ id: p.id, progress: p.progress ?? 0 })),
    },
  })
  const {
    register,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = form
  const benchMode = useWatch({ control, name: 'benchMode' })
  const featuredId = useWatch({ control, name: 'featuredProjectId' })
  const benchId = useWatch({ control, name: 'benchProjectId' })
  const draftPicked = [featuredId, benchMode === 'pick' ? benchId : '']
    .filter(Boolean)
    .some(
      (id) => projects.find((p) => String(p.id) === id)?.published === false,
    )
  const benchPicked = projects.find((p) => String(p.id) === benchId)
  // The projects whose card the front page shows, in the same order.
  const benchShown =
    benchMode === 'none'
      ? []
      : benchMode === 'pick'
        ? benchPicked
          ? [benchPicked]
          : []
        : projects.filter((p) => p.status === 'in-progress' && p.published)
  const benchProgressFields = form.getValues('benchProgress')

  const submit = form.handleSubmit(async (values) => {
    if (values.benchMode === 'pick' && !values.benchProjectId) {
      form.setError('benchProjectId', { message: 'Choose a project' })
      return
    }
    form.clearErrors('root')
    // Only send percentages that changed, so a project with no bar yet
    // doesn't get one just by saving the page.
    const benchProgress = values.benchProgress.filter(({ id, progress }) => {
      const before = projects.find((p) => p.id === id)?.progress ?? null
      return before === null ? progress > 0 : progress !== before
    })
    try {
      await saveHome({
        data: {
          ...values,
          benchProgress,
          featuredProjectId: values.featuredProjectId
            ? Number(values.featuredProjectId)
            : null,
          benchProjectId: values.benchProjectId
            ? Number(values.benchProjectId)
            : null,
        },
      })
      await router.invalidate()
      form.reset(values)
      toast.success('Front page saved.')
    } catch {
      form.setError('root', {
        message: 'The front page couldn’t be saved. Please try again.',
      })
    }
  })

  const projectOptions = projects.map((p) => (
    <option key={p.id} value={String(p.id)}>
      {p.title} — {p.artist} ({statusLabels[p.status as ProjectStatus]}
      {p.published ? '' : ', draft'})
    </option>
  ))

  return (
    <div className="mx-auto max-w-content px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            What visitors see first
          </p>
          <h1 className="mt-2 font-display text-6xl">Front page</h1>
        </div>
        <Button variant="outline" asChild>
          <Link to="/">
            <ExternalLink /> View front page
          </Link>
        </Button>
      </div>

      <form onSubmit={submit} noValidate className="mt-10 max-w-reading">
        <fieldset disabled={isSubmitting} className="space-y-10">
          <legend className="sr-only">Front page</legend>

          <Section title="Headline" description="The big text at the top.">
            <Field
              id="heroTitle"
              label="Headline"
              hint="Each line becomes its own line on the page."
              error={errors.heroTitle?.message}
            >
              <Textarea
                id="heroTitle"
                rows={3}
                aria-invalid={errors.heroTitle ? true : undefined}
                {...register('heroTitle')}
              />
            </Field>
            <Field
              id="heroAccent"
              label="Highlighted last line"
              hint="Shown in italics and the accent color. Leave empty to skip it."
              error={errors.heroAccent?.message}
            >
              <Input id="heroAccent" {...register('heroAccent')} />
            </Field>
            <Field
              id="heroIntro"
              label="Introduction"
              error={errors.heroIntro?.message}
            >
              <Textarea id="heroIntro" rows={3} {...register('heroIntro')} />
            </Field>
            <Field
              id="featuredProjectId"
              label="Record next to the headline"
              hint="Gets the spinning vinyl and the play button."
            >
              <select
                id="featuredProjectId"
                className={selectClass}
                {...register('featuredProjectId')}
              >
                <option value="">Newest release (automatic)</option>
                {projectOptions}
              </select>
            </Field>
          </Section>

          <Section
            title="On the bench"
            description="The work-in-progress card below the shelf."
          >
            <Field id="benchMode" label="Show">
              <select
                id="benchMode"
                className={selectClass}
                {...register('benchMode')}
              >
                {benchModes.map((m) => (
                  <option key={m} value={m}>
                    {benchModeLabels[m]}
                  </option>
                ))}
              </select>
            </Field>
            {benchMode === 'pick' && (
              <Field
                id="benchProjectId"
                label="Project"
                hint="Released projects show their details instead of a progress bar."
                error={errors.benchProjectId?.message}
              >
                <select
                  id="benchProjectId"
                  className={selectClass}
                  aria-invalid={errors.benchProjectId ? true : undefined}
                  {...register('benchProjectId')}
                >
                  <option value="">Choose a project…</option>
                  {projectOptions}
                </select>
              </Field>
            )}
            {benchShown.map((p) => {
              const index = benchProgressFields.findIndex((f) => f.id === p.id)
              const sliderId = `bench-progress-${p.id}`
              if (index === -1) {
                return (
                  <p key={p.id} className="text-xs text-muted-foreground">
                    {p.title} is released, so its card shows its details instead
                    of a progress bar.
                  </p>
                )
              }
              return (
                <div key={p.id} className="grid gap-2">
                  <Label htmlFor={sliderId}>
                    How close is {p.title} to finished?
                  </Label>
                  <Controller
                    control={control}
                    name={`benchProgress.${index}.progress`}
                    render={({ field }) => (
                      <ProgressSlider
                        id={sliderId}
                        value={field.value}
                        onChange={field.onChange}
                        label={`How close ${p.title} is to finished`}
                      />
                    )}
                  />
                </div>
              )
            })}
            {benchMode === 'auto' && benchShown.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No published project is marked “In progress”, so the section is
                hidden. Change a project’s status to show it here.
              </p>
            )}
            {benchMode !== 'none' && (
              <Field
                id="benchLabel"
                label="Label"
                error={errors.benchLabel?.message}
              >
                <Input
                  id="benchLabel"
                  placeholder={homeDefaults.benchLabel}
                  aria-invalid={errors.benchLabel ? true : undefined}
                  {...register('benchLabel')}
                />
              </Field>
            )}
          </Section>

          <Section title="Other headings" description="Further down the page.">
            <Field
              id="shelfTitle"
              label="Shelf heading"
              error={errors.shelfTitle?.message}
            >
              <Input
                id="shelfTitle"
                aria-invalid={errors.shelfTitle ? true : undefined}
                {...register('shelfTitle')}
              />
            </Field>
            <Field
              id="aboutAccent"
              label="Year-by-year heading"
              hint="Follows the number of years, e.g. “9 years, one long-running archive.” Your bio, edited under Profile, sits below it."
              error={errors.aboutAccent?.message}
            >
              <Input id="aboutAccent" {...register('aboutAccent')} />
            </Field>
          </Section>

          {draftPicked && (
            <p
              role="status"
              className="rounded-md border border-chart-4/50 p-3 text-sm text-chart-4"
            >
              You picked a draft. Visitors won’t see it until you make that
              project public, so the automatic choice is shown instead.
            </p>
          )}
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex items-center gap-4">
            <Button type="submit">
              {isSubmitting ? 'Saving…' : 'Save front page'}
            </Button>
            {isDirty && (
              <span className="text-xs text-muted-foreground">
                Unsaved changes
              </span>
            )}
          </div>
        </fieldset>
      </form>
    </div>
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
    <section className="space-y-5 border-t border-border/60 pt-6">
      <div>
        <h2 className="font-display text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
