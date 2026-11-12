// FE-UTIL-PLACECAT-001: what a bulk patch writes onto each place
import { describe, expect, it } from 'vitest';

import type { Place } from '../types';
import { type BulkPlacePatch, resolveBulkPlacePatch } from './placeCategories';

type PlaceCategories = Pick<Place, 'category_id' | 'extra_category_ids'>;

// A place cached before extras existed carries no extra_category_ids key at all.
const RESOLVE_TABLE: Array<[string, PlaceCategories, BulkPlacePatch, Partial<Place>]> = [
  [
    'a new main that was an extra leaves the extras',
    { category_id: 1, extra_category_ids: [7] },
    { category_id: 7 },
    { category_id: 7, extra_category_ids: [] },
  ],
  [
    'add joins the place its own extras',
    { category_id: 1, extra_category_ids: [7] },
    { extra_category_ids: [9], extra_category_mode: 'add' },
    { extra_category_ids: [7, 9] },
  ],
  [
    'remove takes only that id out',
    { category_id: 1, extra_category_ids: [7, 9] },
    { extra_category_ids: [7], extra_category_mode: 'remove' },
    { extra_category_ids: [9] },
  ],
  [
    'replace never keeps the main',
    { category_id: 1, extra_category_ids: [7] },
    { extra_category_ids: [1, 3] },
    { extra_category_ids: [3] },
  ],
  [
    'add on a place without the field starts from none',
    { category_id: 1 },
    { extra_category_ids: [3], extra_category_mode: 'add' },
    { extra_category_ids: [3] },
  ],
  [
    'remove on a place without the field leaves none',
    { category_id: 1 },
    { extra_category_ids: [7], extra_category_mode: 'remove' },
    { extra_category_ids: [] },
  ],
  [
    'a patch without categories passes through',
    { category_id: 1, extra_category_ids: [7] },
    { price: 5 },
    { price: 5 },
  ],
  [
    'a new main on a place without the field writes no extras',
    { category_id: 1 },
    { category_id: 7 },
    { category_id: 7 },
  ],
];

describe('resolveBulkPlacePatch', () => {
  it.each(RESOLVE_TABLE)('FE-UTIL-PLACECAT-001: %s', (_name, place, patch, expected) => {
    const result = resolveBulkPlacePatch(place, patch);
    expect(result).toStrictEqual(expected);
    expect(result).not.toHaveProperty('extra_category_mode');
  });
});
