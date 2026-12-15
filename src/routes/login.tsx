import { login, requestPasswordRecovery, signup } from '@netlify/identity'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { ArrowLeft, KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authMessage } from '@/lib/auth-errors'
import { getStudioAccess } from '@/lib/catalog.functions'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const access = await getStudioAccess()
    if (access.owner) throw redirect({ to: '/studio' })
    return { claimed: access.claimed }
  },
  loader: ({ context }) => ({ claimed: context.claimed }),
  head: () => ({
    meta: [
      { title: 'Sign in — Studio' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: LoginPage,
})

type Mode = 'signin' | 'claim' | 'forgot'
type State =
  | { kind: 'idle' }
  | { kind: 'pending' }
  | { kind: 'error'; message: string }
  | { kind: 'check-email'; message: string }

function LoginPage() {
  const { claimed } = Route.useLoaderData()
  const [mode, setMode] = useState<Mode>(claimed ? 'signin' : 'claim')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const pending = state.kind === 'pending'

  function switchMode(next: Mode) {
    setMode(next)
    setState({ kind: 'idle' })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    if (!email || (mode !== 'forgot' && !password)) {
      setState({ kind: 'error', message: 'Fill in every field.' })
      return
    }
    setState({ kind: 'pending' })

    try {
      if (mode === 'forgot') {
        await requestPasswordRecovery(email)
        setState({
          kind: 'check-email',
          message: `If ${email} owns this Studio, a reset link is on its way. Open it on this device.`,
        })
        return
      }
      if (mode === 'claim') {
        if (password.length < 8) {
          setState({
            kind: 'error',
            message: 'Use at least 8 characters for your password.',
          })
          return
        }
        if (password !== String(fields.get('confirm') ?? '')) {
          setState({ kind: 'error', message: 'The passwords don’t match.' })
          return
        }
        const user = await signup(email, password)
        if (!user.confirmedAt) {
          setState({
            kind: 'check-email',
            message: `We sent a confirmation link to ${email}. Open it to finish setting up your Studio.`,
          })
          return
        }
      } else {
        await login(email, password)
      }
      toast.success('Welcome to the Studio.')
      // A full page load sends the new session cookie to the server.
      window.location.assign('/studio')
    } catch (error) {
      setState({
        kind: 'error',
        message: authMessage(
          error,
          mode === 'claim'
            ? 'signup'
            : mode === 'forgot'
              ? 'recovery'
              : 'signin',
        ),
      })
    }
  }

  const heading =
    mode === 'claim'
      ? 'Claim your Studio'
      : mode === 'forgot'
        ? 'Reset your password'
        : 'Sign in to the Studio'
  const intro =
    mode === 'claim'
      ? 'The Studio is where you add and edit everything in this archive. Create the one account that owns it. Nobody else can sign up afterwards.'
      : mode === 'forgot'
        ? 'Enter the email address you sign in with and we’ll send you a link to choose a new password.'
        : 'Only the owner of this archive can sign in here.'

  return (
    <div className="mx-auto grid max-w-content gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1fr_minmax(0,26rem)] md:py-24">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" /> Back to the archive
        </Link>
        <p className="mt-10 font-mono text-xs uppercase tracking-widest text-primary">
          Private · Studio
        </p>
        <h1 className="mt-3 font-display text-6xl leading-[0.95] sm:text-7xl">
          {heading}
        </h1>
        <p className="mt-6 max-w-reading leading-relaxed text-muted-foreground">
          {intro}
        </p>
      </div>

      <div className="rounded-md border border-border bg-card p-6 sm:p-8">
        {state.kind === 'check-email' ? (
          <div role="status" className="space-y-4">
            <KeyRound className="size-6 text-primary" />
            <p className="font-display text-3xl italic">Check your inbox</p>
            <p className="text-muted-foreground">{state.message}</p>
            <Button variant="outline" onClick={() => switchMode('signin')}>
              Back to sign in
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <fieldset disabled={pending} className="space-y-5">
              <legend className="sr-only">{heading}</legend>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>
              {mode !== 'forgot' && (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <Label htmlFor="password">Password</Label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="rounded-sm text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={
                      mode === 'claim' ? 'new-password' : 'current-password'
                    }
                    required
                  />
                </div>
              )}
              {mode === 'claim' && (
                <div className="space-y-2">
                  <Label htmlFor="confirm">Repeat password</Label>
                  <Input
                    id="confirm"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                  />
                </div>
              )}
              {state.kind === 'error' && (
                <p role="alert" className="text-sm text-destructive">
                  {state.message}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full">
                {pending
                  ? 'One moment…'
                  : mode === 'claim'
                    ? 'Create owner account'
                    : mode === 'forgot'
                      ? 'Send reset link'
                      : 'Sign in'}
              </Button>
              {mode === 'forgot' && (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => switchMode('signin')}
                >
                  Back to sign in
                </Button>
              )}
              {mode === 'claim' && (
                <p className="text-center text-xs text-muted-foreground">
                  Already created it?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </fieldset>
          </form>
        )}
      </div>
    </div>
  )
}
