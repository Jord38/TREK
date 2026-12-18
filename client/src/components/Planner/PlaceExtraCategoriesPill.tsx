import { ChevronDown, X } from 'lucide-react';
import { createElement } from 'react';

import type { useTranslation } from '../../i18n';
import type { Category } from '../../types';
import { safeHexColor } from '../../utils/safeColor';
import { PopoverItem } from '../Packing/PackingPopover';
import { getCategoryIcon } from '../shared/categoryIcons';
import { PopoverListPanel } from '../shared/dialogParts';
import { PILL } from '../shared/DialogShell';
import { usePopoverList } from '../shared/usePopoverList';
import type { PlaceCategoryField } from './usePlaceForm';

type Translate = ReturnType<typeof useTranslation>['t'];

/** A category's icon in its own colour, as the category pills and lists of the head band show it. */
export function CategoryGlyph({ category }: { category: Pick<Category, 'icon' | 'color'> }) {
  return createElement(getCategoryIcon(category.icon), {
    size: 13,
    strokeWidth: 2.2,
    style: { color: safeHexColor(category.color, '') || 'var(--text-muted)' },
  });
}

/**
 * The categories a place is also in, beside its main one: a chip each, taken off with its
 * own button, and an "Also in" pill that opens the list to add more from. The list stays
 * open between clicks, so several can be picked at once.
 */
export function ExtraCategoriesPill({
  categories,
  field,
  t,
}: {
  categories: Category[];
  field: PlaceCategoryField;
  t: Translate;
}) {
  const list = usePopoverList(-1);
  const { open, toggle, triggerRef, listId } = list;
  const offered = categories.filter((c) => String(c.id) !== field.categoryId);
  // Listed in the order of the categories, which drops an extra the trip no longer has.
  const chips = offered.filter((c) => field.extraCategoryIds.includes(c.id));
  if (offered.length === 0) return null;

  return (
    <>
      {chips.map((c) => (
        <span
          key={c.id}
          className="inline-flex flex-none items-center gap-1.5 rounded-full bg-surface-card py-1 pe-1.5 ps-2.5 font-semibold text-content shadow-sm"
        >
          <CategoryGlyph category={c} />
          <span>{c.name}</span>
          <button
            type="button"
            onClick={() => field.onToggleExtra(c.id)}
            aria-label={t('places.removeExtraCategory', { name: c.name })}
            className="grid h-4 w-4 flex-none place-items-center rounded-full text-content-faint transition-colors hover:bg-surface-tertiary hover:text-content"
          >
            <X size={11} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </span>
      ))}
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${PILL} hover:opacity-80`}
      >
        {t('places.extraCategories')}
        <ChevronDown
          size={12}
          strokeWidth={2.2}
          className={`-me-0.5 flex-none text-content-faint transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <PopoverListPanel list={list} label={t('places.extraCategories')} className="min-w-[200px]">
        {offered.map((c) => {
          const on = field.extraCategoryIds.includes(c.id);
          return (
            <PopoverItem
              key={c.id}
              icon={<CategoryGlyph category={c} />}
              label={c.name}
              active={on}
              pressed={on}
              onClick={() => field.onToggleExtra(c.id)}
            />
          );
        })}
      </PopoverListPanel>
    </>
  );
}
