import { useState } from 'react';

import type { BulkCategoryPick } from '../../utils/placeCategories';

type BulkCategoryMode = BulkCategoryPick['mode'];

/** The switch above the category list of the selection bar, in its order. */
export const BULK_CATEGORY_MODES: readonly { mode: BulkCategoryMode; labelKey: string }[] = [
  { mode: 'main', labelKey: 'places.bulkCategoryMain' },
  { mode: 'add', labelKey: 'places.bulkCategoryAdd' },
  { mode: 'remove', labelKey: 'places.bulkCategoryRemove' },
];

/**
 * Whether a category picked for the selected places becomes their main one or is added to
 * or removed from their extras. "No category" exists only for the main one.
 */
export function useBulkCategoryPick() {
  const [mode, setMode] = useState<BulkCategoryMode>('main');
  const pick = (categoryId: number | null): BulkCategoryPick =>
    mode === 'main' || categoryId === null ? { mode: 'main', categoryId } : { mode, categoryId };
  return { mode, setMode, pick };
}
