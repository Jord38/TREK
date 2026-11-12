import type { CategoriesRepository } from '../../db/repositories/Categories.repository';
import type { CollectionsRepository } from '../../db/repositories/Collections.repository';

/** The assigned label ids of each saved place, one batched read; a place without any has no key. */
export async function loadLabelIdsByPlaceIds(
  collections: CollectionsRepository,
  placeIds: number[],
): Promise<Record<number, number[]>> {
  const labelIds: Record<number, number[]> = {};
  for (const { pid, label_id } of await collections.loadLabelIdsByPlaceIds(placeIds)) {
    (labelIds[pid] ??= []).push(label_id);
  }
  return labelIds;
}

/**
 * What a list shows next to its saved places, each read once for all of them
 * and keyed by saved place id; a place without any has no key.
 */
export async function loadCollectionPlaceRelations(
  collections: CollectionsRepository,
  categories: CategoriesRepository,
  placeIds: number[],
): Promise<{
  tags: Record<number, { id: number; name: string; color: string }[]>;
  labelIds: Record<number, number[]>;
  ratings: Record<number, { user_id: number; username: string; avatar: string | null; rating: number }[]>;
  extraCategoryIds: Record<number, number[]>;
}> {
  const tags: Record<number, { id: number; name: string; color: string }[]> = {};
  for (const { pid, id, name, color } of await collections.loadTagsByPlaceIds(placeIds)) {
    (tags[pid] ??= []).push({ id, name, color });
  }
  const labelIds = await loadLabelIdsByPlaceIds(collections, placeIds);
  const ratings: Record<number, { user_id: number; username: string; avatar: string | null; rating: number }[]> = {};
  for (const { pid, ...rating } of await collections.loadRatingsByPlaceIds(placeIds)) {
    (ratings[pid] ??= []).push(rating);
  }
  const extraCategoryIds: Record<number, number[]> = {};
  for (const { collection_place_id, category_id } of await categories.listCollectionPlaceExtras(placeIds)) {
    (extraCategoryIds[collection_place_id] ??= []).push(category_id);
  }
  return { tags, labelIds, ratings, extraCategoryIds };
}
