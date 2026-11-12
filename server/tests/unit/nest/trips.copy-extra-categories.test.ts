/**
 * TripsService.copy and the extra categories of its places: each copied place
 * is in the same categories as the one it came from.
 *
 * Real in-memory SQLite over the container: the service comes out of
 * TripsModule, and the rows are seeded and read through the ORM factories.
 */
import { Categories } from '../../../src/db/entities/Categories.entity';
import { Places } from '../../../src/db/entities/Places.entity';
import { TripsModule } from '../../../src/nest/trips/trips.module';
import { TripsService } from '../../../src/nest/trips/trips.service';
import { createSnapshotTestDb } from '../../helpers/db-mock';
import { inContext } from '../../helpers/factories/context';
import { addExtraCategories, makeCategory, makePlace } from '../../helpers/factories/places';
import { findRow } from '../../helpers/factories/rows';
import { makeTrip } from '../../helpers/factories/trips';
import { makeUser } from '../../helpers/factories/users';
import { createTestModule, type TestModule } from '../../helpers/test-module';
import { MikroORM } from '@mikro-orm/core';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const db = createSnapshotTestDb();
let t: TestModule;
let svc: TripsService;
const orm = () => t.get(MikroORM);

beforeAll(async () => {
  t = await createTestModule({ db, imports: [TripsModule] });
  svc = t.get(TripsService);
});

afterAll(async () => {
  await t.close();
  db.close();
});

async function extrasOf(placeId: number): Promise<number[]> {
  const rows = await inContext(orm(), (em) => em.getRepository(Categories).listPlaceExtras([placeId]));
  return rows.map((row) => row.category_id);
}

describe('copy: extra categories', () => {
  it("TRIP-SVC-COPY-EXTRA-001: a copied trip keeps every place's extra categories", async () => {
    const { user } = await makeUser(orm());
    const trip = await makeTrip(orm(), user.id, { title: 'Japan' });
    const attraction = await makeCategory(orm(), { name: 'Attraction' });
    const cars = await makeCategory(orm(), { name: 'Cars' });
    const nature = await makeCategory(orm(), { name: 'Nature' });
    const daikoku = await makePlace(orm(), trip.id, { name: 'Daikoku PA', category: attraction.id });
    await addExtraCategories(orm(), daikoku.id, [cars.id]);
    const fuji = await makePlace(orm(), trip.id, { name: 'Mount Fuji', category: attraction.id });
    await addExtraCategories(orm(), fuji.id, [nature.id, cars.id]);
    await makePlace(orm(), trip.id, { name: 'Temple', category: attraction.id });

    const newTripId = await svc.copy(trip.id, user.id, 'Japan again');

    const copied = async (name: string) => {
      const place = await findRow(orm(), Places, { trip: newTripId, name });
      if (!place) throw new Error(`expected ${name} in the copied trip`);
      return place;
    };
    expect(await extrasOf((await copied('Daikoku PA')).id)).toEqual([cars.id]);
    expect(await extrasOf((await copied('Mount Fuji')).id)).toEqual([cars.id, nature.id]);
    expect(await extrasOf((await copied('Temple')).id)).toEqual([]);
    // The source keeps its own.
    expect(await extrasOf(daikoku.id)).toEqual([cars.id]);
    expect(await extrasOf(fuji.id)).toEqual([cars.id, nature.id]);
  });
});
