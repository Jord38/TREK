// FE-PLANNER-BULKPICK-001 to FE-PLANNER-BULKPICK-002: the mode switch of the bulk category dialogs
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useBulkCategoryPick } from './useBulkCategoryPick';

describe('useBulkCategoryPick', () => {
  it('FE-PLANNER-BULKPICK-001: starts on the main category, where a pick sets the main or clears it', () => {
    const { result } = renderHook(() => useBulkCategoryPick());
    expect(result.current.mode).toBe('main');
    expect(result.current.pick(4)).toEqual({ mode: 'main', categoryId: 4 });
    expect(result.current.pick(null)).toEqual({ mode: 'main', categoryId: null });
  });

  it('FE-PLANNER-BULKPICK-002: in add or remove a pick hands that mode with the category', () => {
    const { result } = renderHook(() => useBulkCategoryPick());
    act(() => result.current.setMode('add'));
    expect(result.current.pick(4)).toEqual({ mode: 'add', categoryId: 4 });
    act(() => result.current.setMode('remove'));
    expect(result.current.pick(4)).toEqual({ mode: 'remove', categoryId: 4 });
  });
});
