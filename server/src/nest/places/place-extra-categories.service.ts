import { Categories } from '../../db/entities/Categories.entity';
import type { CategoriesRepository, CopyPairs } from '../../db/repositories/Categories.repository';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Injectable } from '@nestjs/common';
import { nextExtraCategoryIds, type ExtraCategoryChange } from '@trek/shared';

/** The categories a trip place is in beside its main one: read for the list, written with each place write. */
@Injectable()
export class PlaceExtraCategoriesService {
  constructor(@InjectRepository(Categories) private readonly categoriesRepo: CategoriesRepository) {}

  /** Each place's extra category ids, ascending; a place without any has no key. */
  async byPlaceIds(placeIds: number[]): Promise<Record<number, number[]>> {
    const extrasByPlaceId: Record<number, number[]> = {};
    for (const { place_id, category_id } of await this.categoriesRepo.listPlaceExtras(placeIds)) {
      (extrasByPlaceId[place_id] ??= []).push(category_id);
    }
    return extrasByPlaceId;
  }

  /** Files each `[from, to]` copy under the extra categories of its original. The caller holds the transaction. */
  async copy(copies: CopyPairs): Promise<void> {
    await this.categoriesRepo.copyPlaceExtras(copies);
  }

  /**
   * Applies `change` to the place's extras next to `mainCategoryId`, the main
   * category the place has once this write is done. An id that names no
   * category (a stale offline replay, a typo from the assistant) drops out
   * rather than failing the write on its foreign key. The main may arrive as a
   * string: the open create and update bodies carry what the place form holds.
   * The caller holds the transaction.
   */
  async write(placeId: number, mainCategoryId: number | string | null, change?: ExtraCategoryChange): Promise<void> {
    const main = mainCategoryId == null || mainCategoryId === '' ? null : Number(mainCategoryId);
    const current = (await this.byPlaceIds([placeId]))[placeId] ?? [];
    const known =
      change && change.mode !== 'remove'
        ? { mode: change.mode, ids: await this.categoriesRepo.existingIds([...change.ids]) }
        : change;
    const next = nextExtraCategoryIds(current, main, known);
    if (next.length === current.length && next.every((id, i) => id === current[i])) return;
    await this.categoriesRepo.deletePlaceExtras(placeId);
    await this.categoriesRepo.insertPlaceExtras(placeId, next);
  }
}
