import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { EditorSkeleton } from '@/components/studio/editor-skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { profileInput } from '@/lib/catalog-schema'
import { getStudioProfile, saveProfile } from '@/lib/studio.functions'

export const Route = createFileRoute('/studio/profile')({
  loader: () => getStudioProfile(),
  pendingComponent: EditorSkeleton,
  head: () => ({ meta: [{ title: 'Profile — Studio' }] }),
  component: ProfilePage,
})

const profileForm = profileInput.extend({
  since: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Use a four-digit year'),
})
type ProfileFormValues = z.infer<typeof profileForm>

function ProfilePage() {
  const artist = Route.useLoaderData()
  const router = useRouter()
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileForm),
    defaultValues: { ...artist, since: String(artist.since) },
  })
  const {
    register,
    formState: { errors, isSubmitting, isDirty },
  } = form

  const submit = form.handleSubmit(async (values) => {
    form.clearErrors('root')
    try {
      await saveProfile({ data: { ...values, since: Number(values.since) } })
      await router.invalidate()
      form.reset(values)
      toast.success('Profile saved.')
    } catch {
      form.setError('root', {
        message: 'Your profile couldn’t be saved. Please try again.',
      })
    }
  })

  return (
    <div className="mx-auto max-w-content px-4 py-12 sm:px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Shown in the header, footer and home page
      </p>
      <h1 className="mt-2 font-display text-6xl">Artist profile</h1>

      <form onSubmit={submit} noValidate className="mt-10 max-w-reading">
        <fieldset disabled={isSubmitting} className="space-y-6">
          <legend className="sr-only">Artist profile</legend>
          <div className="space-y-2">
            <Label htmlFor="name">Artist or project name</Label>
            <Input
              id="name"
              aria-invalid={errors.name ? true : undefined}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location">Based in</Label>
              <Input
                id="location"
                placeholder="City, country"
                {...register('location')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="since">Making records since</Label>
              <Input
                id="since"
                inputMode="numeric"
                aria-invalid={errors.since ? true : undefined}
                {...register('since')}
              />
              {errors.since && (
                <p className="text-xs text-destructive">
                  {errors.since.message}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              rows={6}
              className="min-h-36"
              {...register('bio')}
            />
            <p className="text-xs text-muted-foreground">
              A few sentences shown on the home page.
            </p>
          </div>
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex items-center gap-4">
            <Button type="submit">
              {isSubmitting ? 'Saving…' : 'Save profile'}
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
