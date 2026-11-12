import { describe, it, expect } from 'vitest'
import { buildPlace } from '../../tests/helpers/factories'
import {
  RATING_FLOORS, countActivePlacesFilters, matchesCategoryFilter, matchesPlacesFilter,
  matchesPoolFilter, matchesRatingFloor, nextCategoryFilterMode, splitCategoryFilters,
  type CategoryFilterMode,
} from './placesFilter'

const NONE = new Map<string, CategoryFilterMode>()
const filters = (entries: Array<[string, CategoryFilterMode]>) => new Map(entries)

const DAIKOKU = buildPlace({ id: 1, category_id: 1, extra_category_ids: [7] })
const TEMPLE = buildPlace({ id: 2, category_id: 1, extra_category_ids: [] })
const HARUNA = buildPlace({ id: 3, category_id: 2, extra_category_ids: [7] })
const BARE = buildPlace({ id: 4, category_id: null, extra_category_ids: [] })
const EXTRAS_ONLY = buildPlace({ id: 5, category_id: null, extra_category_ids: [7] })
// A place cached before extras existed carries no extra_category_ids key at all.
const LEGACY = buildPlace({ id: 6, category_id: 1 })
const PLACES = { DAIKOKU, TEMPLE, HARUNA, BARE, EXTRAS_ONLY, LEGACY }

// A place's keys are its main id (or 'uncategorized') plus its extras: any hidden key hides it,
// otherwise a key must be shown once anything is shown.
const CATEGORY_FILTER_TABLE: Array<[string, Map<string, CategoryFilterMode>, Record<keyof typeof PLACES, boolean>]> = [
  ['nothing set', NONE, { DAIKOKU: true, TEMPLE: true, HARUNA: true, BARE: true, EXTRAS_ONLY: true, LEGACY: true }],
  ['7 hidden', filters([['7', 'hidden']]), { DAIKOKU: false, TEMPLE: true, HARUNA: false, BARE: true, EXTRAS_ONLY: false, LEGACY: true }],
  ['1 shown', filters([['1', 'shown']]), { DAIKOKU: true, TEMPLE: true, HARUNA: false, BARE: false, EXTRAS_ONLY: false, LEGACY: true }],
  ['7 shown', filters([['7', 'shown']]), { DAIKOKU: true, TEMPLE: false, HARUNA: true, BARE: false, EXTRAS_ONLY: true, LEGACY: false }],
  ['1 shown, 7 hidden', filters([['1', 'shown'], ['7', 'hidden']]), { DAIKOKU: false, TEMPLE: true, HARUNA: false, BARE: false, EXTRAS_ONLY: false, LEGACY: true }],
  ['2 and 7 shown', filters([['2', 'shown'], ['7', 'shown']]), { DAIKOKU: true, TEMPLE: false, HARUNA: true, BARE: false, EXTRAS_ONLY: true, LEGACY: false }],
  ['uncategorized shown', filters([['uncategorized', 'shown']]), { DAIKOKU: false, TEMPLE: false, HARUNA: false, BARE: true, EXTRAS_ONLY: true, LEGACY: false }],
  ['uncategorized hidden', filters([['uncategorized', 'hidden']]), { DAIKOKU: true, TEMPLE: true, HARUNA: true, BARE: false, EXTRAS_ONLY: false, LEGACY: true }],
]

describe('placesFilter', () => {
  it('FE-UTIL-PLFILTER-001: offers the same floors as the collections bar', () => {
    expect(RATING_FLOORS).toEqual(['all', 5, 4, 3, 2, 1])
  })

  it.each(CATEGORY_FILTER_TABLE)(
    'FE-UTIL-PLFILTER-002: category filter with %s matches main and extra categories',
    (_name, categoryFilters, expected) => {
      const actual = Object.fromEntries(
        Object.entries(PLACES).map(([key, place]) => [key, matchesCategoryFilter(place, categoryFilters)]),
      )
      expect(actual).toEqual(expected)
    },
  )

  it('FE-UTIL-PLFILTER-003: the rating floor keeps places at or above it and drops the unrated', () => {
    expect(matchesRatingFloor(buildPlace({ rating_avg: null }), 'all')).toBe(true)
    expect(matchesRatingFloor(buildPlace({ rating_avg: null }), 1)).toBe(false)
    expect(matchesRatingFloor(buildPlace({ rating_avg: 4 }), 4)).toBe(true)
    expect(matchesRatingFloor(buildPlace({ rating_avg: 3.9 }), 4)).toBe(false)
  })

  it('FE-UTIL-PLFILTER-004: the pool filter reads the planned sets, and a null set filters nothing', () => {
    const planned = buildPlace({ id: 1 })
    const loose = buildPlace({ id: 2, route_geometry: '[[1,2],[3,4]]' })
    const ids = new Set([1])
    expect(matchesPoolFilter(planned, 'all', { plannedIds: ids })).toBe(true)
    expect(matchesPoolFilter(planned, 'unplanned', { plannedIds: ids })).toBe(false)
    expect(matchesPoolFilter(loose, 'unplanned', { plannedIds: ids })).toBe(true)
    expect(matchesPoolFilter(planned, 'planned', { plannedIds: ids })).toBe(true)
    expect(matchesPoolFilter(loose, 'planned', { plannedIds: ids })).toBe(false)
    expect(matchesPoolFilter(planned, 'tracks', { plannedIds: ids })).toBe(false)
    expect(matchesPoolFilter(loose, 'tracks', { plannedIds: ids })).toBe(true)
    expect(matchesPoolFilter(planned, 'unplanned', { plannedIds: null })).toBe(true)
    expect(matchesPoolFilter(loose, 'planned', { plannedIds: null })).toBe(true)
  })

  it('FE-UTIL-PLFILTER-005: "planned" can be narrowed to the open day while "unplanned" stays trip-wide', () => {
    const elsewhere = buildPlace({ id: 1 })
    const sets = { plannedIds: new Set([1, 2]), plannedFilterIds: new Set([2]) }
    expect(matchesPoolFilter(elsewhere, 'planned', sets)).toBe(false)
    expect(matchesPoolFilter(elsewhere, 'unplanned', sets)).toBe(false)
  })

  it('FE-UTIL-PLFILTER-006: the combined matcher needs pool, category and rating to agree', () => {
    const place = buildPlace({ id: 1, category_id: 4, rating_avg: 4.5 })
    const sets = { plannedIds: new Set<number>() }
    const state = { filter: 'unplanned', categoryFilters: filters([['4', 'shown']]), ratingFilter: 4 as const }
    expect(matchesPlacesFilter(place, state, sets)).toBe(true)
    expect(matchesPlacesFilter(place, { ...state, ratingFilter: 5 }, sets)).toBe(false)
    expect(matchesPlacesFilter(place, { ...state, categoryFilters: filters([['9', 'shown']]) }, sets)).toBe(false)
    expect(matchesPlacesFilter(place, state, { plannedIds: new Set([1]) })).toBe(false)
  })

  it('FE-UTIL-PLFILTER-007: counts each filter that narrows, the category filters once', () => {
    expect(countActivePlacesFilters({ filter: 'all', categoryFilters: NONE, ratingFilter: 'all' })).toBe(0)
    expect(countActivePlacesFilters({ filter: 'planned', categoryFilters: NONE, ratingFilter: 'all' })).toBe(1)
    expect(countActivePlacesFilters({ filter: 'all', categoryFilters: filters([['1', 'shown'], ['2', 'hidden']]), ratingFilter: 'all' })).toBe(1)
    expect(countActivePlacesFilters({ filter: 'all', categoryFilters: filters([['1', 'hidden']]), ratingFilter: 'all' })).toBe(1)
    expect(countActivePlacesFilters({ filter: 'tracks', categoryFilters: filters([['1', 'shown']]), ratingFilter: 3 })).toBe(3)
  })

  it('FE-UTIL-PLFILTER-008: a category cycles from off to shown to hidden and back to off', () => {
    expect(nextCategoryFilterMode(undefined)).toBe('shown')
    expect(nextCategoryFilterMode('shown')).toBe('hidden')
    expect(nextCategoryFilterMode('hidden')).toBeUndefined()
  })

  it('FE-UTIL-PLFILTER-009: splits the filter into the ids that are shown and the ids that are hidden', () => {
    expect(splitCategoryFilters(NONE)).toEqual({ shown: [], hidden: [] })
    expect(splitCategoryFilters(filters([['1', 'shown'], ['uncategorized', 'hidden'], ['7', 'hidden']])))
      .toEqual({ shown: ['1'], hidden: ['uncategorized', '7'] })
  })
})
