/**
 * The extra categories of a place when it moves between a trip and a list:
 * saving a trip place to a list (one at a time and in bulk) and copying a
 * saved place into a trip both carry them along.
 */
import { Places } from '../../../src/db/entities/Places.entity';
import { CollectionsModule } from '../../../src/nest/collections/collections.module';
import { CollectionsService } from '../../../src/nest/collections/collections.service';
import { createSnapshotTestDb } from '../../helpers/db-mock';
import { addExtraCategories, makeCategory, makePlace } from '../../helpers/factories/places';
import { findRow } from '../../helpers/factories/rows';
import { makeTrip } from '../../helpers/factories/trips';
import { makeUser } from '../../helpers/factories/users';
import { resetTestDb } from '../../helpers/test-db';
import { createTestModule, type TestModule } from '../../helpers/test-module';
import { createTestOrm, type TestOrm } from '../../helpers/test-orm';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const db = createSnapshotTestDb();
let t: TestModule;
let orm: TestOrm;
let svc: CollectionsService;

beforeAll(async () => {
  t = await createTestModule({ db, imports: [CollectionsModule] });
  svc = t.get(CollectionsService);
  orm = await createTestOrm(db);
});
beforeEach(() => {
  resetTestDb(db);
  orm.clear();
  t.realtime.reset();
});
afterAll(async () => {
  await orm.close();
  await t.close();
  db.close();
});

/** A user with a trip and a list, and the categories to file places under. */
async function seed() {
  const { user } = await makeUser(orm);
  const trip = await makeTrip(orm, user.id);
  const attraction = (await makeCategory(orm, { name: 'Attraction' })).id;
  const cars = (await makeCategory(orm, { name: 'Cars' })).id;
  const nature = (await makeCategory(orm, { name: 'Nature' })).id;
  const col = await svc.createCollection(user.id, { name: 'Japan' });
  return { userId: user.id, tripId: trip.id, collectionId: col.id, attraction, cars, nature };
}

/** A trip place under `main` that is also in `extras`. */
async function tripPlace(tripId: number, name: string, main: number, extras: number[] = []): Promise<number> {
  const place = await makePlace(orm, tripId, { name, category: main });
  await addExtraCategories(orm, place.id, extras);
  return place.id;
}

/** The extra categories of each place of the list, by place name. */
async function extrasInList(userId: number, collectionId: number): Promise<Record<string, number[] | undefined>> {
  const { places } = await svc.getCollection(userId, collectionId);
  return Object.fromEntries(places.map((place) => [place.name, place.extra_category_ids]));
}

describe('CollectionsService: extra categories', () => {
  it('COLL-EXTRA-001: saving a trip place to a list carries its extras', async () => {
    const { userId, tripId, collectionId, attraction, cars } = await seed();
    const daikoku = await tripPlace(tripId, 'Daikoku PA', attraction, [cars]);

    await svc.saveFromTripPlace(userId, collectionId, tripId, daikoku);

    expect(await extrasInList(userId, collectionId)).toEqual({ 'Daikoku PA': [cars] });
  });

  it('COLL-EXTRA-002: the bulk save from a trip carries each place its own extras', async () => {
    const { userId, tripId, collectionId, attraction, cars, nature } = await seed();
    const daikoku = await tripPlace(tripId, 'Daikoku PA', attraction, [cars]);
    const fuji = await tripPlace(tripId, 'Mount Fuji', attraction, [nature]);
    const temple = await tripPlace(tripId, 'Temple', attraction);

    await svc.saveFromTripPlaces(userId, collectionId, tripId, [daikoku, fuji, temple]);

    expect(await extrasInList(userId, collectionId)).toEqual({
      'Daikoku PA': [cars],
      'Mount Fuji': [nature],
      Temple: [],
    });
  });

  it('COLL-EXTRA-004: a save whose main category is one of the source extras does not file it as an extra too', async () => {
    const { userId, tripId, collectionId, attraction, cars, nature } = await seed();
    const daikoku = await tripPlace(tripId, 'Daikoku PA', attraction, [cars, nature]);

    // A stale client: another device already moved Cars from extra to main.
    const { place } = await svc.savePlace(userId, {
      collection_id: collectionId,
      name: 'Daikoku PA',
      category_id: cars,
      source_trip_id: tripId,
      source_place_id: daikoku,
    });

    expect([place?.category_id, place?.extra_category_ids]).toEqual([cars, [nature]]);
  });

  it('COLL-EXTRA-003: copying a saved place into a trip carries its extras', async () => {
    const { userId, tripId, collectionId, attraction, cars } = await seed();
    const daikoku = await tripPlace(tripId, 'Daikoku PA', attraction, [cars]);
    await svc.saveFromTripPlace(userId, collectionId, tripId, daikoku);
    const { places } = await svc.getCollection(userId, collectionId);
    const target = await makeTrip(orm, userId);
    t.realtime.broadcastMock.mockClear();

    await svc.copyToTrip(
      userId,
      { trip_id: target.id, place_ids: places.map((place) => place.id) },
      svc.tripEvents(target.id, undefined),
    );

    const copy = await findRow(orm, Places, { trip: target.id, name: 'Daikoku PA' });
    const created = t.realtime.broadcastMock.mock.calls.filter(([, event]) => event === 'place:created');
    expect(created).toHaveLength(1);
    expect((created[0][2] as { place: { id: number; extra_category_ids: number[] } }).place).toMatchObject({
      id: copy?.id,
      extra_category_ids: [cars],
    });
  });
});
