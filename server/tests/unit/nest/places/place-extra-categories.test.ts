/**
 * A place's extra categories beside its one main category: written with the
 * place by create, update and bulk update, read back on every place payload
 * and list row, and matched by the list's category filter.
 */
import { Categories } from '../../../../src/db/entities/Categories.entity';
import { Places } from '../../../../src/db/entities/Places.entity';
import { CategoriesRepository } from '../../../../src/db/repositories/Categories.repository';
import { isUpdateConflict } from '../../../../src/nest/common/conflictResult';
import { PlaceExtraCategoriesService } from '../../../../src/nest/places/place-extra-categories.service';
import type { PlaceUpdateInput } from '../../../../src/nest/places/place-inputs';
import { PlacesModule } from '../../../../src/nest/places/places.module';
import { PlacesService } from '../../../../src/nest/places/places.service';
import { createSnapshotTestDb } from '../../../helpers/db-mock';
import { addExtraCategories, makeCategory, makePlace } from '../../../helpers/factories/places';
import { countRows } from '../../../helpers/factories/rows';
import { makeTrip } from '../../../helpers/factories/trips';
import { makeUser } from '../../../helpers/factories/users';
import { resetTestDb } from '../../../helpers/test-db';
import { createTestModule, type TestModule } from '../../../helpers/test-module';
import { createTestOrm, type TestOrm } from '../../../helpers/test-orm';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const db = createSnapshotTestDb();
let t: TestModule;
let orm: TestOrm;
let svc: PlacesService;

beforeAll(async () => {
  t = await createTestModule({ db, imports: [PlacesModule] });
  svc = t.get(PlacesService);
  orm = await createTestOrm(db);
});
beforeEach(() => {
  resetTestDb(db);
  orm.clear();
});
afterAll(async () => {
  await orm.close();
  await t.close();
  db.close();
});

/** A trip and four categories to file its places under. */
async function seed() {
  const { user } = await makeUser(orm);
  const trip = await makeTrip(orm, user.id);
  const attraction = (await makeCategory(orm, { name: 'Attraction' })).id;
  const cars = (await makeCategory(orm, { name: 'Cars' })).id;
  const nature = (await makeCategory(orm, { name: 'Nature' })).id;
  const onsen = (await makeCategory(orm, { name: 'Onsen' })).id;
  return { tripId: trip.id, trip: String(trip.id), attraction, cars, nature, onsen };
}

/** A place under `main` that is also in `extras`. */
async function placeIn(tripId: number, name: string, main: number, extras: number[] = []): Promise<number> {
  const place = await makePlace(orm, tripId, { name, category: main });
  await addExtraCategories(orm, place.id, extras);
  return place.id;
}

async function extrasOf(trip: string, placeId: number): Promise<number[] | undefined> {
  return (await svc.get(trip, String(placeId)))?.extra_category_ids;
}

/** The place an update wrote; a missing place or a conflict fails the case. */
async function updated(trip: string, placeId: number, body: PlaceUpdateInput) {
  const place = await svc.update(trip, String(placeId), body);
  if (!place || isUpdateConflict(place)) throw new Error(`expected place ${placeId} to be updated`);
  return place;
}

describe('PlacesService: extra categories', () => {
  it('PLACE-EXTRA-001: create stores the extras, dropping the main category and unknown ids', async () => {
    const { trip, attraction, cars } = await seed();

    const place = await svc.create(trip, {
      name: 'Daikoku PA',
      category_id: attraction,
      extra_category_ids: [cars, attraction, 999999],
    });

    expect(place.category_id).toBe(attraction);
    expect(place.extra_category_ids).toEqual([cars]);
  });

  it('PLACE-EXTRA-002: get and list carry extra_category_ids, [] when a place has none', async () => {
    const { tripId, trip, attraction, cars, onsen } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction, [onsen, cars]);
    const temple = await placeIn(tripId, 'Temple', attraction);

    expect(await extrasOf(trip, daikoku)).toEqual([cars, onsen]);
    expect(await extrasOf(trip, temple)).toEqual([]);
    const listed = await svc.list(trip, {});
    expect(Object.fromEntries(listed.map((p) => [p.name, p.extra_category_ids]))).toEqual({
      'Daikoku PA': [cars, onsen],
      Temple: [],
    });
  });

  it('PLACE-EXTRA-003: update replaces the extras, and [] clears them', async () => {
    const { tripId, trip, attraction, cars, nature, onsen } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction, [cars]);

    expect((await updated(trip, daikoku, { extra_category_ids: [onsen, nature] })).extra_category_ids).toEqual([
      nature,
      onsen,
    ]);
    expect((await updated(trip, daikoku, { extra_category_ids: [] })).extra_category_ids).toEqual([]);
    expect(await extrasOf(trip, daikoku)).toEqual([]);
  });

  it('PLACE-EXTRA-004: an update without extra_category_ids leaves the extras alone', async () => {
    const { tripId, trip, attraction, cars, nature } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction, [cars, nature]);

    await updated(trip, daikoku, { name: 'Daikoku Parking Area' });

    expect(await extrasOf(trip, daikoku)).toEqual([cars, nature]);
  });

  it('PLACE-EXTRA-005: making an extra the main category drops it from the extras', async () => {
    const { tripId, trip, attraction, cars, nature } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction, [cars, nature]);

    const place = await updated(trip, daikoku, { category_id: cars });

    expect(place.category_id).toBe(cars);
    expect(place.extra_category_ids).toEqual([nature]);
  });

  it('PLACE-EXTRA-006: updateMany add and remove change only the given ids on each place', async () => {
    const { tripId, trip, attraction, cars, nature, onsen } = await seed();
    const a = await placeIn(tripId, 'Daikoku PA', attraction, [cars]);
    const b = await placeIn(tripId, 'Hakone', attraction, [nature]);

    await svc.updateMany(trip, [a, b], { extra_category_ids: [onsen], extra_category_mode: 'add' });
    expect(await extrasOf(trip, a)).toEqual([cars, onsen]);
    expect(await extrasOf(trip, b)).toEqual([nature, onsen]);

    await svc.updateMany(trip, [a, b], { extra_category_ids: [cars], extra_category_mode: 'remove' });
    expect(await extrasOf(trip, a)).toEqual([onsen]);
    expect(await extrasOf(trip, b)).toEqual([nature, onsen]);
  });

  it("PLACE-EXTRA-007: the list's category filter matches the main or an extra category", async () => {
    const { tripId, trip, attraction, cars, nature } = await seed();
    await placeIn(tripId, 'Daikoku PA', attraction, [cars]);
    await placeIn(tripId, 'Car museum', cars);
    await placeIn(tripId, 'Temple', attraction, [nature]);

    const listed = await svc.list(trip, { category: String(cars) });

    expect(listed.map((p) => p.name).sort()).toEqual(['Car museum', 'Daikoku PA']);
  });

  it("PLACE-EXTRA-008: deleting a category takes it off every place's extras", async () => {
    const { tripId, trip, attraction, cars } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction, [cars]);

    await orm.repo(Categories).remove(cars);

    expect(await extrasOf(trip, daikoku)).toEqual([]);
  });

  it('PLACE-EXTRA-009: the place and its extras are one write: a failing extras insert leaves no place', async () => {
    const { tripId, trip, attraction, cars } = await seed();
    const spy = vi
      .spyOn(CategoriesRepository.prototype, 'insertPlaceExtras')
      .mockRejectedValueOnce(new Error('disk full'));

    await expect(
      svc.create(trip, { name: 'Half Place', category_id: attraction, extra_category_ids: [cars] }),
    ).rejects.toThrow('disk full');

    expect(await countRows(orm, Places, { trip: tripId })).toBe(0);
    spy.mockRestore();
  });

  it('PLACE-EXTRA-010: write drops a main category given as a string, as an open body carries it', async () => {
    const { tripId, trip, attraction, cars, nature } = await seed();
    const daikoku = await placeIn(tripId, 'Daikoku PA', attraction);

    await t.get(PlaceExtraCategoriesService).write(daikoku, String(cars), { mode: 'replace', ids: [cars, nature] });

    expect(await extrasOf(trip, daikoku)).toEqual([nature]);
  });
});
