import { Input } from '@/components/ui/input'

/** "How close to finished": a slider with a matching number box. */
export function ProgressSlider({
  id,
  value,
  onChange,
  label,
}: {
  id: string
  value: number
  onChange: (value: number) => void
  /** Accessible name for the slider and number box. */
  label: string
}) {
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="h-1.5 flex-1 cursor-pointer accent-primary"
      />
      <div className="flex items-center gap-1">
        <Input
          inputMode="numeric"
          aria-label={`${label}, in percent`}
          value={String(value)}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, ''))
            onChange(clamp(Number.isFinite(n) ? n : 0))
          }}
          className="h-8 w-14 text-right font-mono text-xs"
        />
        <span className="font-mono text-xs text-muted-foreground">%</span>
      </div>
    </div>
  )
}
