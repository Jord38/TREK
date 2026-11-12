import { ReactNode } from 'react'
import { Check, EyeOff, MapPin, Star } from 'lucide-react'
import MChip from '../../../components/MChip'
import { useTripStore } from '../../../../store/tripStore'
import { getCategoryIcon } from '../../../../components/shared/categoryIcons'
import { RATING_FLOORS, UNCATEGORIZED, splitCategoryFilters, type CategoryFilterMode } from '../../../../utils/placesFilter'
import { useTranslation } from '../../../../i18n'
import { usePlacesCategoryFilter } from '../../../../components/Planner/usePlacesPool'
import type { Category, Place } from '../../../../types'

/**
 * The phone's places filter controls, shared by the places browser's filter panel
 * and the map's filter sheet. Both read and write the trip store, so whichever one
 * the user touches, the list and the map markers follow (#1541).
 */

/**
 * 17px (panel) / 19px (row) square checkbox in the demo's act-fill style. `hidden` swaps
 * the tick for a crossed eye in an empty square: a category the list leaves out.
 */
export function SquareCheck({ checked, hidden = false, big = false }: { checked: boolean; hidden?: boolean; big?: boolean }) {
  let tone = 'border-[color:var(--m-trackoff)] text-transparent'
  if (checked) tone = 'border-[color:var(--m-act)] bg-m-act text-m-actfg'
  else if (hidden) tone = 'border-[color:var(--m-trackoff)] text-m-muted'
  const Mark = hidden ? EyeOff : Check
  return (
    <span
      className={`flex flex-none items-center justify-center border-[1.5px] ${
        big ? 'h-[19px] w-[19px] rounded-[6px]' : 'h-[17px] w-[17px] rounded-[5px]'
      } ${tone}`}
    >
      <Mark size={big ? 12 : 11} strokeWidth={hidden ? 2.4 : 3} />
    </span>
  )
}

function CategoryFilterRow({ mode, onToggle, label, children }: {
  mode: CategoryFilterMode | undefined
  onToggle: () => void
  label: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  const hidden = mode === 'hidden'
  return (
    <button
      type="button"
      onClick={onToggle}
      role="checkbox"
      aria-checked={mode === 'shown'}
      data-state={mode ?? 'neutral'}
      className="flex min-h-[44px] w-full items-center gap-[10px] border-b border-[color:var(--m-rowbr)] px-[13px] py-[10px] text-start last:border-b-0"
    >
      <SquareCheck checked={mode === 'shown'} hidden={hidden} />
      {children}
      <span className={`min-w-0 flex-1 truncate text-[0.78125rem] font-medium ${hidden ? 'text-m-faint line-through' : 'text-m-ink'}`}>{label}</span>
      {hidden && <span className="sr-only">{t('places.categoryHidden')}</span>}
    </button>
  )
}

/**
 * The trip's categories as a three-state list (a tap cycles off, shown, hidden), plus
 * "no category" while a place has none, under a hint that says how it works.
 */
export function MCategoryFilterList({ categories, places }: { categories: Category[]; places: Place[] }) {
  const { t } = useTranslation()
  const { categoryFilters, toggleCategoryFilter: toggle } = usePlacesCategoryFilter()
  const hiddenCount = splitCategoryFilters(categoryFilters).hidden.length
  return (
    <>
      <div className="flex items-baseline justify-between gap-[10px] border-b border-[color:var(--m-rowbr)] px-[13px] py-[8px] text-caption text-m-muted">
        <span>{t('places.categoryFilterHint')}</span>
        {hiddenCount > 0 && <span className="flex-none font-medium text-m-ink">{t('places.categoriesHidden', { count: hiddenCount })}</span>}
      </div>
      {categories.map(c => {
        const CatIcon = getCategoryIcon(c.icon)
        return (
          <CategoryFilterRow
            key={c.id}
            mode={categoryFilters.get(String(c.id))}
            onToggle={() => toggle(String(c.id))}
            label={c.name}
          >
            <CatIcon size={14} strokeWidth={2} className="flex-none" style={{ color: c.color || 'var(--m-muted)' }} />
          </CategoryFilterRow>
        )
      })}
      {places.some(p => p.category_id == null) && (
        <CategoryFilterRow
          mode={categoryFilters.get(UNCATEGORIZED)}
          onToggle={() => toggle(UNCATEGORIZED)}
          label={t('places.noCategory')}
        >
          <MapPin size={14} strokeWidth={2} className="flex-none text-m-faint" />
        </CategoryFilterRow>
      )}
    </>
  )
}

/**
 * A minimum of stars, the same floors as the desktop list and the collections bar
 * (#1435). `onPick` runs after a floor is chosen: the places browser drops its
 * selection then, as it does for a new pool.
 */
export function MRatingFloorChips({ onPick }: { onPick?: () => void } = {}) {
  const { t } = useTranslation()
  const ratingFilter = useTripStore(s => s.placesRatingFilter)
  const setRatingFilter = useTripStore(s => s.setPlacesRatingFilter)
  return (
    <div role="group" aria-label={t('places.filterByRating')} className="flex flex-wrap gap-[6px]">
      {RATING_FLOORS.map(floor => (
        <MChip key={String(floor)} size="tap" pressable active={ratingFilter === floor} onClick={() => { setRatingFilter(floor); onPick?.() }}>
          {floor === 'all' ? t('common.all') : (
            <>
              <Star size={12} strokeWidth={2.2} fill="currentColor" className="flex-none" />
              {`${floor}+`}
            </>
          )}
        </MChip>
      ))}
    </div>
  )
}
