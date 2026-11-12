import { placesApi } from '../api/client'
import { offlineDb, replaceTripRows, upsertPlaces } from '../db/offlineDb'
import { mutationQueue, generateUUID, nextTempId } from '../sync/mutationQueue'
import { isEffectivelyOffline } from '../sync/networkMode'
import { onlineThenCache } from './withOfflineFallback'
import type { Place } from '../types'
import { resolveBulkPlacePatch, type BulkPlacePatch } from '../utils/placeCategories'

/**
 * What of a write the optimistic row keeps. `fieldOrigins` says which fields the
 * user typed; it travels in the queued body for the server's origin tracking and
 * is no column of the place.
 */
function placeRow(data: Record<string, unknown>): Record<string, unknown> {
  const { fieldOrigins: _origins, ...row } = data
  return row
}

/**
 * What one place's queued PUT carries for a bulk patch. The single-place route replaces
 * the extras it is sent, so a patch that leaves them alone sends none, and an add or
 * remove sends the place's own result, or no extras while no row says what it holds.
 */
function bulkPutBody(row: Place | undefined, data: BulkPlacePatch): Partial<Place> {
  const { extra_category_mode: mode = 'replace', ...fields } = data
  if (!fields.extra_category_ids) return fields
  if (row || mode === 'replace') return resolveBulkPlacePatch(row ?? {}, data)
  const { extra_category_ids: _unknown, ...rest } = fields
  return rest
}

export const placeRepo = {
  async list(tripId: number | string, params?: Record<string, unknown>): Promise<{ places: Place[] }> {
    return onlineThenCache(
      async () => {
        const result = await placesApi.list(tripId, params)
        // Filtered lists are a subset; only the whole list may drop what it lacks.
        void (params ? upsertPlaces(result.places) : replaceTripRows('places', Number(tripId), result.places))
        return result
      },
      async () => ({
        places: await offlineDb.places
          .where('trip_id').equals(Number(tripId)).toArray(),
      }),
    )
  },

  async create(tripId: number | string, data: Record<string, unknown> & { name: string }): Promise<{ place: Place }> {
    if (isEffectivelyOffline()) {
      const tempId = nextTempId()
      const tempPlace: Place = {
        ...(placeRow(data) as Partial<Place>),
        id: tempId,
        trip_id: Number(tripId),
        name: (data.name as string) ?? 'New place',
      } as Place
      await offlineDb.places.put(tempPlace)
      const id = generateUUID()
      await mutationQueue.enqueue({
        id,
        tripId: Number(tripId),
        method: 'POST',
        url: `/trips/${tripId}/places`,
        body: data,
        resource: 'places',
        tempId,
      })
      return { place: tempPlace }
    }
    const result = await placesApi.create(tripId, data)
    offlineDb.places.put(result.place)
    return result
  },

  async update(tripId: number | string, id: number | string, data: Record<string, unknown>): Promise<{ place: Place }> {
    if (isEffectivelyOffline()) {
      const existing = await offlineDb.places.get(Number(id))
      // trip_id has to be there even when nothing was cached: every read goes
      // through places.where('trip_id'), and clearTripData() evicts by it too —
      // a row without it is invisible and never cleaned up.
      const optimistic: Place = {
        ...(existing ?? {} as Place),
        ...(placeRow(data) as Partial<Place>),
        id: Number(id),
        trip_id: Number(tripId),
      }
      await offlineDb.places.put(optimistic)
      const mutId = generateUUID()
      const isTemp = Number(id) < 0
      await mutationQueue.enqueue({
        id: mutId,
        tripId: Number(tripId),
        method: 'PUT',
        url: isTemp ? `/trips/${tripId}/places/{id}` : `/trips/${tripId}/places/${id}`,
        body: data,
        resource: 'places',
        entityId: Number(id),
        baseUpdatedAt: existing?.updated_at ?? null,
        ...(isTemp ? { tempEntityId: Number(id) } : {}),
      })
      return { place: optimistic }
    }
    const result = await placesApi.update(tripId, id, data)
    offlineDb.places.put(result.place)
    return result
  },

  async delete(tripId: number | string, id: number | string): Promise<{ success?: boolean; tourPlaceIds?: number[] }> {
    if (isEffectivelyOffline()) {
      // A tour is a place plus its facet; the server's cascade drops both.
      await offlineDb.places.delete(Number(id))
      await offlineDb.tours.delete(Number(id))
      const mutId = generateUUID()
      const isTemp = Number(id) < 0
      await mutationQueue.enqueue({
        id: mutId,
        tripId: Number(tripId),
        method: 'DELETE',
        url: isTemp ? `/trips/${tripId}/places/{id}` : `/trips/${tripId}/places/${id}`,
        body: undefined,
        resource: 'places',
        entityId: Number(id),
        ...(isTemp ? { tempEntityId: Number(id) } : {}),
      })
      return { success: true }
    }
    const result = await placesApi.delete(tripId, id)
    offlineDb.places.delete(Number(id))
    offlineDb.tours.delete(Number(id))
    return result
  },

  async deleteMany(tripId: number | string, ids: number[]): Promise<{ deleted?: number[]; count?: number; tourPlaceIds?: number[] }> {
    if (isEffectivelyOffline()) {
      await offlineDb.places.bulkDelete(ids)
      await offlineDb.tours.bulkDelete(ids)
      for (const id of ids) {
        const mutId = generateUUID()
        const isTemp = id < 0
        await mutationQueue.enqueue({
          id: mutId,
          tripId: Number(tripId),
          method: 'DELETE',
          url: isTemp ? `/trips/${tripId}/places/{id}` : `/trips/${tripId}/places/${id}`,
          body: undefined,
          resource: 'places',
          entityId: id,
          ...(isTemp ? { tempEntityId: id } : {}),
        })
      }
      return { deleted: ids, count: ids.length }
    }
    const result = await placesApi.bulkDelete(tripId, ids)
    await offlineDb.places.bulkDelete(ids)
    await offlineDb.tours.bulkDelete(ids)
    return result
  },

  /** `known` are rows to read a place from offline when the cache lacks it, such as the store's. */
  async updateMany(
    tripId: number | string,
    ids: number[],
    data: BulkPlacePatch,
    known: readonly Place[] = []
  ): Promise<{ updated: number[]; count: number }> {
    if (isEffectivelyOffline()) {
      const knownById = new Map(known.map(p => [p.id, p]))
      const queued: number[] = []
      // Offline fans out one queued PUT per id (mirrors deleteMany's DELETE fan-out).
      for (const id of ids) {
        const existing = await offlineDb.places.get(id)
        if (existing) await offlineDb.places.put({ ...existing, ...resolveBulkPlacePatch(existing, data) })
        const row = existing ?? knownById.get(id)
        const body = bulkPutBody(row, data)
        if (Object.keys(body).length === 0) continue
        queued.push(id)
        const mutId = generateUUID()
        const isTemp = id < 0
        await mutationQueue.enqueue({
          id: mutId,
          tripId: Number(tripId),
          method: 'PUT',
          url: isTemp ? `/trips/${tripId}/places/{id}` : `/trips/${tripId}/places/${id}`,
          body,
          resource: 'places',
          entityId: id,
          baseUpdatedAt: row?.updated_at ?? null,
          ...(isTemp ? { tempEntityId: id } : {}),
        })
      }
      return { updated: queued, count: queued.length }
    }
    const result = await placesApi.bulkUpdate(tripId, ids, data as Parameters<typeof placesApi.bulkUpdate>[2])
    const cached = (await offlineDb.places.bulkGet(ids)).filter((p): p is Place => !!p)
    await offlineDb.places.bulkPut(cached.map(p => ({ ...p, ...resolveBulkPlacePatch(p, data) })))
    return result
  },
}
