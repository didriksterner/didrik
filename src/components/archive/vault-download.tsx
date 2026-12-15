import { Download } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import {
  downloadVaultFile,
  uploadErrorMessage,
} from '@/components/studio/upload-client'

/** Download button for a stored vault file. Rendered only for the owner. */
export function VaultDownload({
  uploadId,
  label,
}: {
  uploadId: string
  label: string
}) {
  const [progress, setProgress] = useState<number | null>(null)

  async function download() {
    setProgress(0)
    try {
      await downloadVaultFile(uploadId, setProgress)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        toast.error(uploadErrorMessage(error))
    } finally {
      setProgress(null)
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={progress !== null}
      aria-label={`Download ${label}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-mono text-[0.6rem] uppercase tracking-widest transition-colors hover:border-foreground disabled:opacity-70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Download className="size-3" />
      {progress === null ? 'Download' : `${Math.round(progress * 100)}%`}
    </button>
  )
}
