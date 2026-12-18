import type { Place } from '../types'

/**
 * The trip's places filter, in one place: the pool (all / unplanned / planned /
 * tracks), the category set and the minimum rating. The desktop list, the phone
 * list and the map markers of both shells apply this same predicate to the same
 * values, held in the trip store (#1541). The map keeps two deliberate
 * differences of its own: with a day open, "planned" shows that day's plan only
 * (#2024), and the stops of collapsed days are left off the map (except under
 * "planned").
 */

/** A minimum of average stars: 'all', or a floor that unrated places fall through. */
export type PlacesRatingFloor = number | 'all'

/** The floors offered by every rating picker, the same as the collections bar (#1435). */
export const RATING_FLOORS = ['all', 5, 4, 3, 2, 1] as const

/** The pseudo category id that stands for "no category". */
export const UNCATEGORIZED = 'uncategorized'

/** What a category does in the filter: its places are the only ones kept, or are always left out. */
export type CategoryFilterMode = 'shown' | 'hidden'

/** Category id (or `UNCATEGORIZED`) to its mode; a category with no entry is off. */
export type CategoryFilters = ReadonlyMap<string, CategoryFilterMode>

/** The click cycle of a category: off, shown, hidden, off again. */
export function nextCategoryFilterMode(mode: CategoryFilterMode | undefined): CategoryFilterMode | undefined {
  if (mode === undefined) return 'shown'
  return mode === 'shown' ? 'hidden' : undefined
}

/** The category ids of a filter by mode, so a view can name what is shown and count what is hidden. */
export function splitCategoryFilters(categoryFilters: CategoryFilters): { shown: string[]; hidden: string[] } {
  const entries = Array.from(categoryFilters)
  return {
    shown: entries.filter(([, mode]) => mode === 'shown').map(([id]) => id),
    hidden: entries.filter(([, mode]) => mode === 'hidden').map(([id]) => id),
  }
}

/**
 * A place counts under its main category (or `UNCATEGORIZED` without one) and under each
 * extra category. Any hidden category among them hides the place; otherwise, once
 * something is shown, one of them has to be.
 */
export function matchesCategoryFilter(place: Place, categoryFilters: CategoryFilters): boolean {
  if (categoryFilters.size === 0) return true
  const main = place.category_id == null ? UNCATEGORIZED : String(place.category_id)
  const modes = [main, ...(place.extra_category_ids ?? []).map(String)].map((key) => categoryFilters.get(key))
  if (modes.includes('hidden')) return false
  return !Array.from(categoryFilters.values()).includes('shown') || modes.includes('shown')
}

export function matchesRatingFloor(place: Place, floor: PlacesRatingFloor): boolean {
  if (floor === 'all') return true
  return place.rating_avg != null && place.rating_avg >= floor
}

export interface PoolFilterSets {
  /** Every place planned anywhere in the trip: what 'unplanned' leaves out. */
  plannedIds: ReadonlySet<number> | null
  /**
   * What 'planned' keeps. Defaults to `plannedIds`; the planner narrows it to the
   * open day (#2024) while 'unplanned' stays trip-wide.
   */
  plannedFilterIds?: ReadonlySet<number> | null
}

/** A null set means "not needed for this filter" and filters nothing out. */
export function matchesPoolFilter(place: Place, filter: string, { plannedIds, plannedFilterIds = plannedIds }: PoolFilterSets): boolean {
  if (filter === 'unplanned') return !plannedIds?.has(place.id)
  if (filter === 'planned') return !plannedFilterIds || plannedFilterIds.has(place.id)
  if (filter === 'tracks') return !!place.route_geometry
  return true
}

export interface PlacesFilterState {
  filter: string
  categoryFilters: CategoryFilters
  ratingFilter: PlacesRatingFloor
}

/** Pool, categories and rating together — the whole filter the store holds. */
export function matchesPlacesFilter(place: Place, state: PlacesFilterState, sets: PoolFilterSets): boolean {
  return matchesPoolFilter(place, state.filter, sets)
    && matchesCategoryFilter(place, state.categoryFilters)
    && matchesRatingFloor(place, state.ratingFilter)
}

/**
 * How many of the three filters are narrowing the places (0 to 3): the pool, the
 * categories (however many are shown or hidden) and the rating floor. Drives the badge on
 * the phone's filter buttons.
 */
export function countActivePlacesFilters({ filter, categoryFilters, ratingFilter }: PlacesFilterState): number {
  return (filter !== 'all' ? 1 : 0) + (categoryFilters.size > 0 ? 1 : 0) + (ratingFilter !== 'all' ? 1 : 0)
}
