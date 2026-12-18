import { MapPin, Tag } from 'lucide-react'
import MSheet from '../../../components/MSheet'
import MSegmented from '../../../components/MSegmented'
import { TileHeader } from '../sheets/MTripSheetUi'
import { getCategoryIcon } from '../../../../components/shared/categoryIcons'
import { BULK_CATEGORY_MODES, useBulkCategoryPick } from '../../../../components/Planner/useBulkCategoryPick'
import { useTranslation } from '../../../../i18n'
import type { Category } from '../../../../types'
import type { BulkCategoryPick } from '../../../../utils/placeCategories'

interface MPlacesBulkCategorySheetProps {
  open: boolean
  count: number
  categories: Category[]
  onPick: (pick: BulkCategoryPick) => void
  onClose: () => void
}

/**
 * Category picker of the places-pool selection toolbar: one tap sets the category as
 * the main one of every selected place, or adds it to or removes it from their extras
 * (mobile counterpart of PlacesBulkCategoryModal).
 */
export default function MPlacesBulkCategorySheet({ open, count, categories, onPick, onClose }: MPlacesBulkCategorySheetProps) {
  const { t } = useTranslation()
  return (
    <MSheet open={open} onClose={onClose} variant="card" material="glass" ariaLabel={t('places.changeCategory')}>
      <div className="flex-none px-[18px] pt-4">
        <TileHeader
          icon={<Tag size={19} strokeWidth={1.8} />}
          title={t('places.changeCategory')}
          sub={t('places.selectionCount', { count })}
          onClose={onClose}
          closeLabel={t('common.close')}
        />
      </div>
      <CategoryPicks categories={categories} onPick={onPick} />
    </MSheet>
  )
}

/** Mounted with each opening of the sheet, so every opening starts on the main category as the desktop dialog does. */
function CategoryPicks({ categories, onPick }: Pick<MPlacesBulkCategorySheetProps, 'categories' | 'onPick'>) {
  const { t } = useTranslation()
  const { mode, setMode, pick } = useBulkCategoryPick()
  return (
    <>
      <MSegmented<BulkCategoryPick['mode']>
        className="mx-[18px] mt-3 flex-none"
        value={mode}
        onChange={setMode}
        options={BULK_CATEGORY_MODES.map(m => ({ value: m.mode, label: t(m.labelKey) }))}
      />
      <div className="m-scroll-fade mt-2 min-h-0 flex-1 overflow-y-auto px-[10px] pb-3 pt-[10px]">
        {categories.map(c => {
          const CatIcon = getCategoryIcon(c.icon)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(pick(c.id))}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-[11px] text-start text-[0.84375rem] font-medium text-m-ink"
            >
              <CatIcon size={16} strokeWidth={2} className="flex-none" style={{ color: c.color || 'var(--m-muted)' }} />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
            </button>
          )
        })}
        {mode === 'main' && (
          <button
            type="button"
            onClick={() => onPick(pick(null))}
            className={`flex w-full items-center gap-3 px-2 py-[11px] text-start text-[0.84375rem] font-medium text-m-muted ${
              categories.length > 0 ? 'border-t border-[color:var(--m-rowbr)]' : ''
            }`}
          >
            <MapPin size={16} strokeWidth={2} className="flex-none text-m-faint" />
            <span className="min-w-0 flex-1 truncate">{t('places.noCategory')}</span>
          </button>
        )}
      </div>
    </>
  )
}
