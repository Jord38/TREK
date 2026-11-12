// FE-PLANNER-PLACEFORM-128 to FE-PLANNER-PLACEFORM-131: the extra categories in the desktop dialog.
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildCategory, buildPlace } from '../../../tests/helpers/factories';
import { placeFormProps, seedPlaceFormStores } from '../../../tests/helpers/placeFormSetup';
import { render, screen, waitFor, within } from '../../../tests/helpers/render';
import { resetAllStores } from '../../../tests/helpers/store';
import PlaceFormModal from './PlaceFormModal';

// CustomTimePicker as a plain text input, see TimePickerStub.
vi.mock('../shared/CustomTimePicker', async () => ({
  default: (await import('../../../tests/helpers/placeForm')).TimePickerStub,
}));

const ATTRACTION = buildCategory({ id: 1, name: 'Attraction', icon: 'Landmark' });
const CARS = buildCategory({ id: 7, name: 'Cars', icon: 'Car' });
const FOOD = buildCategory({ id: 9, name: 'Food', icon: 'Coffee' });
const CATEGORIES = [ATTRACTION, CARS, FOOD];

beforeEach(() => {
  resetAllStores();
  seedPlaceFormStores();
});

describe('PlaceFormModal, the extra categories', () => {
  it('FE-PLANNER-PLACEFORM-128: a place opens with its extras as chips, and a removed chip is saved away', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const place = buildPlace({ id: 71, name: 'Daikoku', category_id: 1, extra_category_ids: [7, 9] });
    render(<PlaceFormModal {...placeFormProps} categories={CATEGORIES} place={place} onSave={onSave} />);

    expect(screen.getByRole('button', { name: 'Remove Cars' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Food' }));
    expect(screen.queryByRole('button', { name: 'Remove Food' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Update$/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ category_id: '1', extra_category_ids: [7] }));
  });

  it('FE-PLANNER-PLACEFORM-129: a new place sends no extras until one is picked from the Also in list', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<PlaceFormModal {...placeFormProps} categories={CATEGORIES} onSave={onSave} />);

    await user.type(screen.getByPlaceholderText(/e\.g\. Eiffel Tower/i), 'Garage');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('extra_category_ids');

    onSave.mockClear();
    await user.click(screen.getByRole('button', { name: 'Also in' }));
    await user.click(within(screen.getByRole('group', { name: 'Also in' })).getByRole('button', { name: 'Cars' }));
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Garage', extra_category_ids: [7] }));
  });

  it('FE-PLANNER-PLACEFORM-130: choosing an extra as the main category takes it out of the extras', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const place = buildPlace({ id: 72, name: 'Daikoku', category_id: 1, extra_category_ids: [7, 9] });
    render(<PlaceFormModal {...placeFormProps} categories={CATEGORIES} place={place} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: /Category:\s*Attraction/ }));
    await user.click(within(screen.getByRole('group', { name: 'Category' })).getByRole('button', { name: 'Cars' }));
    expect(screen.queryByRole('button', { name: 'Remove Cars' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Update$/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ category_id: '7', extra_category_ids: [9] }));
  });

  it('FE-PLANNER-PLACEFORM-131: a place without the extras field saves no extras key, so its extras stay as they are', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const place = buildPlace({ id: 73, name: 'Daikoku', category_id: 1 });
    render(<PlaceFormModal {...placeFormProps} categories={CATEGORIES} place={place} onSave={onSave} />);

    await user.type(screen.getByLabelText('Notes'), 'Open late');
    await user.click(screen.getByRole('button', { name: /^Update$/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ notes: 'Open late' }));
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('extra_category_ids');
  });
});
