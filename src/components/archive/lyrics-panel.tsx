/**
 * Lyrics drawer that opens above the player bar. Collapses with a height
 * transition (skipped for reduced-motion) and is hidden from keyboard and
 * screen readers while closed. `resetKey` changes per track so the scroll
 * position returns to the top when the song changes.
 */
type LyricsPanelProps = {
  id: string
  open: boolean
  lyrics?: string
  resetKey: string
}

export function LyricsPanel({ id, open, lyrics, resetKey }: LyricsPanelProps) {
  return (
    <div
      id={id}
      aria-hidden={!open}
      className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
      }`}
    >
      <div className="overflow-hidden">
        <div
          key={resetKey}
          className={`mx-auto max-h-[45vh] max-w-content overflow-y-auto px-4 py-5 sm:px-6 ${
            open ? '' : 'invisible'
          }`}
        >
          <div className="mx-auto max-w-[60ch] text-[0.95rem] leading-relaxed">
            {(lyrics ?? '').split('\n').map((line, i) => {
              if (line.trim() === '') return <div key={i} className="h-4" />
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
    </div>
  )
}
