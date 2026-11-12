import { idSchema } from '../common/primitives.schema';

import { z } from 'zod';

/** A place carries at most this many extra categories beside its main one. */
export const MAX_EXTRA_CATEGORIES = 50;

export const extraCategoryIdsSchema = z.array(idSchema).max(MAX_EXTRA_CATEGORIES);

export const extraCategoryModeSchema = z.enum(['replace', 'add', 'remove']);
export type ExtraCategoryMode = z.infer<typeof extraCategoryModeSchema>;

export interface ExtraCategoryChange {
  mode: ExtraCategoryMode;
  ids: readonly number[];
}

/**
 * The extra categories a place ends up with after a change.
 *
 * Without a change it is the current set tidied up. The main category is never
 * an extra, so it drops out whatever the change says, which is also how a
 * category that becomes the main one stops being listed twice.
 *
 * @returns unique ids, ascending
 */
export function nextExtraCategoryIds(
  current: readonly number[],
  mainCategoryId: number | null,
  change?: ExtraCategoryChange,
): number[] {
  const base = change?.mode === 'replace' ? change.ids : current;
  const wanted = new Set(base);
  if (change?.mode === 'add') for (const id of change.ids) wanted.add(id);
  if (change?.mode === 'remove') for (const id of change.ids) wanted.delete(id);
  if (mainCategoryId !== null) wanted.delete(mainCategoryId);
  return [...wanted].sort((a, b) => a - b);
}
