import { acceptInvite, handleAuthCallback, updateUser } from '@netlify/identity'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authMessage } from '@/lib/auth-errors'

const callbackKeys = [
  'confirmation_token',
  'recovery_token',
  'invite_token',
  'email_change_token',
  'access_token',
  'error',
]

type PasswordStep = { kind: 'recovery' } | { kind: 'invite'; token: string }

/**
 * Finishes the flows that arrive from Identity emails (confirm address, reset
 * password, accept invite). Mounted once in the root layout.
 */
export function AuthCallback() {
  const [step, setStep] = useState<PasswordStep | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    if (!callbackKeys.some((key) => params.has(key))) return
    handleAuthCallback()
      .then((result) => {
        if (!result) return
        if (result.type === 'recovery') setStep({ kind: 'recovery' })
        else if (result.type === 'invite' && result.token)
          setStep({ kind: 'invite', token: result.token })
        else if (result.type === 'email_change') toast.success('Email updated.')
        else {
          toast.success('You’re signed in.')
          window.location.assign('/studio')
        }
      })
      .catch(() =>
        toast.error('That link has expired or was already used.', {
          description: 'Request a new one from the sign-in page.',
        }),
      )
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!step || pending) return
    const fields = new FormData(event.currentTarget)
    const password = String(fields.get('password') ?? '')
    if (password.length < 8) {
      setError('Use at least 8 characters.')
      return
    }
    if (password !== String(fields.get('confirm') ?? '')) {
      setError('The passwords don’t match.')
      return
    }
    setPending(true)
    setError(null)
    try {
      if (step.kind === 'invite') await acceptInvite(step.token, password)
      else await updateUser({ password })
      toast.success('Password saved.')
      window.location.assign('/studio')
    } catch (err) {
      setError(authMessage(err, 'password'))
      setPending(false)
    }
  }

  return (
    <Dialog
      open={step !== null}
      onOpenChange={(open) => !open && setStep(null)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal">
            {step?.kind === 'invite'
              ? 'Set your password'
              : 'Choose a new password'}
          </DialogTitle>
          <DialogDescription>
            You’ll use it with your email address to sign in to the Studio.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <fieldset disabled={pending} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Repeat password</Label>
              <Input
                id="confirm-password"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="submit">
                {pending ? 'Saving…' : 'Save password'}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  )
}
