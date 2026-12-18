// FE-PLANNER-EXTRACAT-001 to FE-PLANNER-EXTRACAT-005: the extra categories of the place dialog's head band.
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { buildCategory } from '../../../tests/helpers/factories';
import { render, screen, within } from '../../../tests/helpers/render';
import { ExtraCategoriesPill } from './PlaceExtraCategoriesPill';
import type { PlaceCategoryField } from './usePlaceForm';

const t = (key: string, params?: Record<string, string | number>) =>
  ({
    'places.extraCategories': 'Also in',
    'places.removeExtraCategory': `Remove ${params?.name}`,
  })[key] ?? key;

const ATTRACTION = buildCategory({ id: 1, name: 'Attraction', icon: 'Landmark' });
const CARS = buildCategory({ id: 7, name: 'Cars', icon: 'Car' });
const FOOD = buildCategory({ id: 9, name: 'Food', icon: 'Coffee' });
const CATEGORIES = [ATTRACTION, CARS, FOOD];

function setup(overrides: Partial<PlaceCategoryField> = {}, categories = CATEGORIES) {
  const field: PlaceCategoryField = {
    categoryId: String(ATTRACTION.id),
    onCategory: vi.fn(),
    extraCategoryIds: [],
    onToggleExtra: vi.fn(),
    ...overrides,
  };
  render(<ExtraCategoriesPill categories={categories} field={field} t={t} />);
  return field;
}

describe('ExtraCategoriesPill', () => {
  it('FE-PLANNER-EXTRACAT-001: shows one chip per extra by name, and only the Also in button for none', () => {
    setup({ extraCategoryIds: [7, 9] });
    expect(screen.getByText('Cars')).toBeInTheDocument();
    expect(screen.getByText('Food')).toBeInTheDocument();
    expect(screen.queryByText('Attraction')).not.toBeInTheDocument();
  });

  it('FE-PLANNER-EXTRACAT-002: a chip is taken off with its Remove button', async () => {
    const user = userEvent.setup();
    const field = setup({ extraCategoryIds: [7, 9] });
    await user.click(screen.getByRole('button', { name: 'Remove Cars' }));
    expect(field.onToggleExtra).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('FE-PLANNER-EXTRACAT-003: the Also in list offers every category but the main, pressed by membership', async () => {
    const user = userEvent.setup();
    setup({ extraCategoryIds: [7] });
    expect(screen.queryByRole('group', { name: 'Also in' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Also in' }));
    const list = screen.getByRole('group', { name: 'Also in' });
    const offered = within(list).getAllByRole('button');
    expect(offered.map((button) => button.textContent)).toEqual(['Cars', 'Food']);
    expect(within(list).getByRole('button', { name: 'Cars' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(list).getByRole('button', { name: 'Food' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('FE-PLANNER-EXTRACAT-004: a click in the list toggles that category and leaves the list open', async () => {
    const user = userEvent.setup();
    const field = setup({ extraCategoryIds: [7] });
    await user.click(screen.getByRole('button', { name: 'Also in' }));
    const list = screen.getByRole('group', { name: 'Also in' });
    await user.click(within(list).getByRole('button', { name: 'Food' }));
    await user.click(within(list).getByRole('button', { name: 'Cars' }));
    expect(field.onToggleExtra).toHaveBeenNthCalledWith(1, 9);
    expect(field.onToggleExtra).toHaveBeenNthCalledWith(2, 7);
    expect(screen.getByRole('group', { name: 'Also in' })).toBeInTheDocument();
  });

  it('FE-PLANNER-EXTRACAT-005: an extra that is no longer a category shows no chip, and no main means every category is offered', async () => {
    const user = userEvent.setup();
    setup({ categoryId: '', extraCategoryIds: [7, 99] });
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Also in' }));
    const list = screen.getByRole('group', { name: 'Also in' });
    expect(within(list).getAllByRole('button')).toHaveLength(3);
  });
});
