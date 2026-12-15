import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { PartialDateInput } from './partial-date-input'

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <PartialDateInput
        id="date"
        label="Release date"
        value={value}
        onChange={setValue}
      />
      <output data-testid="value">{value}</output>
    </>
  )
}

const precision = () =>
  screen.getByRole('combobox', { name: 'How precise the release date is' })

describe('PartialDateInput', () => {
  it('narrows an exact date to a month, then a year', async () => {
    const user = userEvent.setup()
    render(<Harness initial="2019-05-14" />)
    await user.selectOptions(precision(), 'month')
    expect(screen.getByTestId('value')).toHaveTextContent(/^2019-05$/)
    expect(
      screen.getByRole('combobox', { name: 'Release date, month' }),
    ).toHaveValue('05')
    await user.selectOptions(precision(), 'year')
    expect(screen.getByTestId('value')).toHaveTextContent(/^2019$/)
  })

  it('keeps "year only" while a year is being typed', async () => {
    const user = userEvent.setup()
    render(<Harness initial="2019" />)
    const year = screen.getByRole('textbox')
    await user.clear(year)
    await user.type(year, '2008')
    expect(screen.getByTestId('value')).toHaveTextContent(/^2008$/)
    expect(precision()).toHaveValue('year')
  })

  it('widens a year to a full date starting on 1 January', async () => {
    const user = userEvent.setup()
    render(<Harness initial="2008" />)
    await user.selectOptions(precision(), 'day')
    expect(screen.getByTestId('value')).toHaveTextContent(/^2008-01-01$/)
  })
})
