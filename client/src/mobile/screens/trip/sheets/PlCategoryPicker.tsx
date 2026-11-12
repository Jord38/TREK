import { Ban, Check, Plus } from 'lucide-react'
import { createElement } from 'react'
import { getCategoryIcon } from '../../../../components/shared/categoryIcons'
import { useNewCategory, type PlaceCategoryField } from '../../../../components/Planner/usePlaceForm'
import { FIELD_CLS } from './PlSheetChrome'
import type { TripPlanner } from '../MTripShell'

interface PlCategoryPickerProps {
  planner: TripPlanner
  field: PlaceCategoryField
}

const PILL_BASE =
  'flex flex-none items-center gap-[5px] rounded-full px-[11px] py-[6px] text-[0.71875rem] font-semibold'

const pillTone = (on: boolean) => (on ? 'bg-m-act text-m-actfg' : 'bg-[color:var(--m-ic)] text-m-muted')

/**
 * Category pills of the place form: "no category" + every trip category, plus
 * an inline create flow (dashed pill → name input) the demo leaves out but the
 * desktop form has; new categories are selected right away. Under them an
 * "Also in" row toggles the extra categories, which are never the main one.
 */
export default function PlCategoryPicker({ planner, field }: PlCategoryPickerProps) {
  const { t, toast, categories, tripActions } = planner
  const { categoryId: value, onCategory: onChange, extraCategoryIds, onToggleExtra } = field
  const {
    open: creating, setOpen: setCreating, name: newName, setName: setNewName, saving, submit: handleCreate,
  } = useNewCategory({ variant: 'sheet', create: tripActions.addCategory, onCreated: onChange, t, toast })
  const extraOptions = (categories || []).filter(cat => String(cat.id) !== value)

  return (
    <div>
      <div role="group" aria-label={t('places.formCategory')} className="flex flex-wrap gap-[6px]">
        <button
          type="button"
          onClick={() => onChange('')}
          className={`${PILL_BASE} ${pillTone(value === '')}`}
        >
          <Ban size={13} strokeWidth={2} />
          {t('places.noCategory')}
        </button>
        {(categories || []).map(cat => {
          const active = value === String(cat.id)
          const Icon = getCategoryIcon(cat.icon)
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange(String(cat.id))}
              className={`${PILL_BASE} ${pillTone(active)}`}
            >
              <Icon size={13} strokeWidth={2} />
              {cat.name}
            </button>
          )
        })}
        {!creating ? (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className={`${PILL_BASE} border-[1.5px] border-dashed border-[color:var(--m-trackoff)] text-m-muted`}
          >
            <Plus size={13} strokeWidth={2.2} />
            {t('mobileTrip.newCategory')}
          </button>
        ) : (
          <div className="mt-1 flex w-full items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleCreate()
                }
              }}
              placeholder={t('places.categoryNamePlaceholder')}
              autoFocus
              className={`${FIELD_CLS} flex-1`}
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newName.trim() || saving}
              aria-label={t('common.add')}
              className="flex h-10 w-10 flex-none items-center justify-center rounded-[12px] bg-m-act text-m-actfg disabled:opacity-40"
            >
              <Check size={15} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false)
                setNewName('')
              }}
              className="flex-none text-[0.78125rem] font-semibold text-m-muted"
            >
              {t('common.cancel')}
            </button>
          </div>
        )}
      </div>
      {extraOptions.length > 0 && (
        <div role="group" aria-label={t('places.extraCategories')} className="mt-[10px] flex flex-wrap items-center gap-[6px]">
          <span className="text-caption font-semibold text-m-muted">{t('places.extraCategories')}</span>
          {extraOptions.map(cat => {
            const on = extraCategoryIds.includes(cat.id)
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleExtra(cat.id)}
                className={`${PILL_BASE} ${pillTone(on)}`}
              >
                {createElement(getCategoryIcon(cat.icon), { size: 13, strokeWidth: 2 })}
                {cat.name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
