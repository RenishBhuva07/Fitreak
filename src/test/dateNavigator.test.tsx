// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { DateNavigator } from '../shared/DateNavigator'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('DateNavigator', () => {
  it('renders Today, Yesterday, and weekday labels across year boundaries', () => {
    function Harness() {
      const [day, setDay] = useState('2027-01-01')
      return <DateNavigator value={day} onChange={setDay} today="2027-01-01" max="2027-01-01" />
    }

    render(<Harness />)

    expect(screen.getByText('Today')).toBeTruthy()
    const nextBtn = screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement
    expect(nextBtn.disabled).toBe(true)

    const prevBtn = screen.getByRole('button', { name: 'Previous day' })
    fireEvent.click(prevBtn)
    expect(screen.getByText('Yesterday')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement).disabled).toBe(
      false,
    )

    fireEvent.click(prevBtn)
    expect(screen.getByText('Wednesday')).toBeTruthy()
  })

  it('respects min date and allows future dates when max is omitted', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <DateNavigator value="2027-01-01" onChange={onChange} today="2027-01-01" min="2027-01-01" />,
    )

    expect((screen.getByRole('button', { name: 'Previous day' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect((screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement).disabled).toBe(
      false,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(onChange).toHaveBeenCalledWith('2027-01-02')

    rerender(
      <DateNavigator value="2027-01-01" onChange={onChange} today="2027-01-01" max="2027-01-01" />,
    )
    expect((screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })

  it('opens the calendar dialog and supports returning to Today', () => {
    function Harness() {
      const [day, setDay] = useState('2026-12-28')
      return <DateNavigator value={day} onChange={setDay} today="2027-01-01" max="2027-01-01" />
    }

    render(<Harness />)
    expect(screen.getByText('Monday')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }))
    expect(screen.getByRole('dialog', { name: 'Choose date' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByText('Today')).toBeTruthy()
  })
})
