import { type ExtraCategoryMode, nextExtraCategoryIds } from '@trek/shared';

import type { Place } from '../types';

/** What the selection bar does with the category it is handed. */
export type BulkCategoryPick =
  { mode: 'main'; categoryId: number | null } | { mode: 'add' | 'remove'; categoryId: number };

/** A change for many places at once; `extra_category_mode` says how its extras meet each place's own. */
export type BulkPlacePatch = Partial<Place> & { extra_category_mode?: ExtraCategoryMode };

/**
 * The change one place gets from a bulk patch, which is what the server writes on it: its
 * own extras added to or taken from, and never its main category among them.
 *
 * A place without extras that only gets a new main is written without the key, so a write
 * built from a row cached before extras existed does not clear the ones the server holds.
 */
export function resolveBulkPlacePatch(
  place: Pick<Place, 'category_id' | 'extra_category_ids'>,
  patch: BulkPlacePatch
): Partial<Place> {
  const { extra_category_mode: mode = 'replace', ...fields } = patch;
  const ids = patch.extra_category_ids;
  const newMain = 'category_id' in patch;
  if (!ids && !(newMain && place.extra_category_ids)) return fields;
  const mainCategoryId = (newMain ? patch.category_id : place.category_id) ?? null;
  const change = ids && { mode, ids };
  return {
    ...fields,
    extra_category_ids: nextExtraCategoryIds(place.extra_category_ids ?? [], mainCategoryId, change),
  };
}
