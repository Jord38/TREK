import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '../../../helpers/render'
import MPlacesBulkCategorySheet from '../../../../src/mobile/screens/trip/places/MPlacesBulkCategorySheet'
import type { Category } from '../../../../src/types'

// FE-MOB-PBULK-001 to FE-MOB-PBULK-009

const CATEGORIES = [
  { id: 1, name: 'Sights', color: '#123456', icon: 'landmark' },
  { id: 2, name: 'Food', color: '', icon: 'unknown-icon' },
] as unknown as Category[]

function renderSheet(over: { open?: boolean; count?: number; categories?: Category[] } = {}) {
  const onPick = vi.fn()
  const onClose = vi.fn()
  const view = render(
    <MPlacesBulkCategorySheet
      open={over.open ?? true}
      count={over.count ?? 3}
      categories={over.categories ?? CATEGORIES}
      onPick={onPick}
      onClose={onClose}
    />,
  )
  return { ...view, onPick, onClose }
}

describe('MPlacesBulkCategorySheet', () => {
  it('FE-MOB-PBULK-001: titles the sheet and reports how many places the pick applies to', () => {
    renderSheet()
    expect(screen.getByRole('dialog', { name: 'Change category' })).toBeInTheDocument()
    expect(screen.getByText('3 selected')).toBeInTheDocument()
  })

  it('FE-MOB-PBULK-002: lists every category plus the clear-category row', () => {
    renderSheet()
    expect(screen.getByRole('button', { name: 'Sights' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Food' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'No Category' })).toBeInTheDocument()
  })

  it('FE-MOB-PBULK-003: hands the picked category id back', () => {
    const { onPick } = renderSheet()
    fireEvent.click(screen.getByRole('button', { name: 'Sights' }))
    expect(onPick).toHaveBeenCalledWith({ mode: 'main', categoryId: 1 })
  })

  it('FE-MOB-PBULK-004: the clear row picks null', () => {
    const { onPick } = renderSheet()
    fireEvent.click(screen.getByRole('button', { name: 'No Category' }))
    expect(onPick).toHaveBeenCalledWith({ mode: 'main', categoryId: null })
  })

  it('FE-MOB-PBULK-005: the close button dismisses without picking', () => {
    const { onPick, onClose } = renderSheet()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
    expect(onPick).not.toHaveBeenCalled()
  })

  it('FE-MOB-PBULK-006: without categories only the clear row remains and it loses its divider', () => {
    renderSheet({ categories: [], count: 1 })
    expect(screen.getByText('1 selected')).toBeInTheDocument()
    const clear = screen.getByRole('button', { name: 'No Category' })
    expect(clear.className).not.toContain('border-t')
    expect(screen.queryByRole('button', { name: 'Sights' })).not.toBeInTheDocument()
  })

  it('FE-MOB-PBULK-007: stays unmounted while closed', () => {
    renderSheet({ open: false })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('FE-MOB-PBULK-008: switching to Add hides the clear row, and a category tap hands an add pick', () => {
    const { onPick } = renderSheet()
    expect(screen.getByRole('tab', { name: 'Main category' })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByRole('tab', { name: 'Add' }))
    expect(screen.queryByRole('button', { name: 'No Category' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sights' }))
    expect(onPick).toHaveBeenCalledWith({ mode: 'add', categoryId: 1 })
  })

  it('FE-MOB-PBULK-009: every opening starts on the main category, as the desktop dialog does', async () => {
    const { rerender, onPick, onClose } = renderSheet()
    fireEvent.click(screen.getByRole('tab', { name: 'Remove' }))

    const sheet = (open: boolean) => (
      <MPlacesBulkCategorySheet open={open} count={3} categories={CATEGORIES} onPick={onPick} onClose={onClose} />
    )
    rerender(sheet(false))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    rerender(sheet(true))

    expect(screen.getByRole('tab', { name: 'Main category' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'No Category' })).toBeInTheDocument()
  })
})
