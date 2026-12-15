import { useState } from 'react'

import { Input } from '@/components/ui/input'
import { type DatePrecision, datePrecision, isPartialDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const selectClass =
  'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30 [&>option]:bg-popover'

const precisionLabels: Record<DatePrecision, string> = {
  day: 'Exact date',
  month: 'Month and year',
  year: 'Year only',
}

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** Reshape a date to another precision, keeping as much of it as possible. */
function toPrecision(value: string, precision: DatePrecision): string {
  const [year = '', month = '', day = ''] = value.split('-')
  const y = /^\d{4}$/.test(year) ? year : String(new Date().getUTCFullYear())
  if (precision === 'year') return y
  const m = /^\d{2}$/.test(month) ? month : '01'
  if (precision === 'month') return `${y}-${m}`
  return `${y}-${m}-${/^\d{2}$/.test(day) ? day : '01'}`
}

/**
 * A date that can be a year ("2019"), a month ("2019-05") or a day
 * ("2019-05-14"), for releases whose exact date isn't known.
 */
export function PartialDateInput({
  id,
  label,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}: {
  id: string
  /** Visible label of the field, used to name the year and month boxes. */
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  invalid?: boolean
  describedBy?: string
}) {
  // Remembered so a half-typed year doesn't flip the precision; a complete
  // date always decides it (e.g. after the form is reset).
  const [chosen, setPrecision] = useState(() => datePrecision(value))
  const precision = isPartialDate(value) ? datePrecision(value) : chosen
  const [year = '', month = '01'] = value.split('-')
  const a11y = {
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
    onBlur,
  }

  const yearBox = (boxId?: string) => (
    <Input
      id={boxId}
      inputMode="numeric"
      autoComplete="off"
      maxLength={4}
      placeholder="YYYY"
      aria-label={boxId ? undefined : `${label}, year`}
      value={year}
      onChange={(e) => {
        const y = e.target.value.replace(/\D/g, '').slice(0, 4)
        onChange(precision === 'month' ? `${y}-${month}` : y)
      }}
      className="w-24 font-mono"
      {...a11y}
    />
  )

  return (
    <div className="flex flex-wrap items-center gap-2">
      {precision === 'day' && (
        <Input
          id={id}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-auto min-w-40 flex-1"
          {...a11y}
        />
      )}
      {precision === 'month' && (
        <>
          <select
            id={id}
            aria-label={`${label}, month`}
            value={month}
            onChange={(e) => onChange(`${year}-${e.target.value}`)}
            className={cn(selectClass, 'flex-1')}
            {...a11y}
          >
            {months.map((name, i) => (
              <option key={name} value={String(i + 1).padStart(2, '0')}>
                {name}
              </option>
            ))}
          </select>
          {yearBox()}
        </>
      )}
      {precision === 'year' && yearBox(id)}
      <select
        aria-label={`How precise the ${label.toLowerCase()} is`}
        value={precision}
        onChange={(e) => {
          const next = e.target.value as DatePrecision
          setPrecision(next)
          onChange(toPrecision(value, next))
        }}
        className={selectClass}
      >
        {(Object.keys(precisionLabels) as DatePrecision[]).map((p) => (
          <option key={p} value={p}>
            {precisionLabels[p]}
          </option>
        ))}
      </select>
    </div>
  )
}
