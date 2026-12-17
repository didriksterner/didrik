import { ChevronDown } from 'lucide-react'

/**
 * Fullscreen lyrics view. The player bar turns into a full-height screen:
 * this panel fills the space above the controls, which stay at the bottom.
 * `resetKey` changes per track so the scroll position returns to the top
 * when the song changes.
 */
type LyricsPanelProps = {
  id: string
  open: boolean
  lyrics?: string
  resetKey: string
  title: string
  subtitle: string
  onClose: () => void
}

export function LyricsPanel({
  id,
  open,
  lyrics,
  resetKey,
  title,
  subtitle,
  onClose,
}: LyricsPanelProps) {
  if (!open) return null

  return (
    <div
      id={id}
      className="flex min-h-0 flex-1 flex-col motion-safe:animate-in motion-safe:fade-in"
    >
      <div className="mx-auto flex w-full max-w-content items-start justify-between gap-4 px-4 pt-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl sm:text-3xl">
            {title}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lyrics"
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ChevronDown className="size-5" />
        </button>
      </div>

      <div
        key={resetKey}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div className="mx-auto max-w-[60ch] pb-8 text-lg leading-relaxed sm:text-xl">
          {(lyrics ?? '').split('\n').map((line, i) => {
            if (line.trim() === '') return <div key={i} className="h-5" />
            // Lines like [Verse 1] or [Chorus] read as quiet section labels.
            const isLabel = /^\[.*\]$/.test(line.trim())
            return (
              <p
                key={i}
                className={isLabel ? 'italic text-muted-foreground' : ''}
              >
                {line}
              </p>
            )
          })}
        </div>
      </div>
    </div>
  )
}
